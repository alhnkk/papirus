"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { Book, Highlight } from "@/lib/types";
import { resolveHighlightColor } from "@/lib/types";
import type { ReaderPalette } from "@/lib/reader-theme";
import { withAlpha } from "@/lib/utils";

export type PdfHandle = {
  next: () => void;
  prev: () => void;
  goToPage: (page: number) => void;
  getPageText: () => Promise<string>;
};

export type PdfOutlineItem = { label: string; page: number; depth: number };

type Props = {
  book: Book;
  page: number;
  zoom: number;
  palette: ReaderPalette;
  highlights: Highlight[];
  onPageChange: (page: number, total: number) => void;
  onTotal: (total: number) => void;
  onOutline: (items: PdfOutlineItem[]) => void;
  onSelect?: (selection: { text: string } | null) => void;
};

function applyPdfHighlights(layer: HTMLElement, highlights: Highlight[], page: number) {
  const spans = Array.from(layer.querySelectorAll<HTMLElement>("span"));
  spans.forEach((span) => {
    span.style.backgroundColor = "";
    span.removeAttribute("data-hl");
  });
  const marks = highlights.filter((h) => h.page === page && h.text.trim().length > 2);
  if (!marks.length || !spans.length) return;

  const parts = spans.map((span) => span.textContent ?? "");
  const full = parts.join("");
  const bounds: { start: number; end: number }[] = [];
  let cursor = 0;
  parts.forEach((part) => {
    bounds.push({ start: cursor, end: cursor + part.length });
    cursor += part.length;
  });

  marks.forEach((h) => {
    const needle = h.text.replace(/\s+/g, " ").trim();
    const pattern = needle
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\s+/g, "\\s+");
    let match: RegExpExecArray | null = null;
    try {
      match = new RegExp(pattern, "i").exec(full);
    } catch {
      return;
    }
    if (!match) return;
    const from = match.index;
    const to = from + match[0].length;
    const color = withAlpha(resolveHighlightColor(h.color), 0.38);
    spans.forEach((span, index) => {
      const bound = bounds[index];
      if (!bound || to <= bound.start || from >= bound.end) return;
      span.style.backgroundColor = color;
      span.setAttribute("data-hl", "1");
    });
  });
}

function canvasFilter(palette: ReaderPalette) {
  if (palette.id === "night" || palette.id === "midnight") {
    return "invert(1) hue-rotate(180deg) contrast(0.92) brightness(1.04)";
  }
  if (palette.id === "sepia") {
    return "sepia(0.22) contrast(0.98)";
  }
  return undefined;
}

export const PdfReader = forwardRef<PdfHandle, Props>(function PdfReader(
  { book, page, zoom, palette, highlights, onPageChange, onTotal, onOutline, onSelect },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<any>(null);
  const renderTaskRef = useRef<any>(null);
  const lastPageRef = useRef(page);
  const targetPageRef = useRef(page);
  const highlightsRef = useRef(highlights);
  highlightsRef.current = highlights;
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    targetPageRef.current = page;
  }, [page]);

  useImperativeHandle(ref, () => ({
    next: () => {
      const target = Math.min(total || 1, targetPageRef.current + 1);
      targetPageRef.current = target;
      onPageChange(target, total);
    },
    prev: () => {
      const target = Math.max(1, targetPageRef.current - 1);
      targetPageRef.current = target;
      onPageChange(target, total);
    },
    goToPage: (p: number) => {
      const target = Math.min(total || 1, Math.max(1, p));
      targetPageRef.current = target;
      onPageChange(target, total);
    },
    getPageText: async () => {
      const doc = docRef.current;
      if (!doc) return "";
      try {
        const p = await doc.getPage(page);
        const content = await p.getTextContent();
        return content.items.map((i: any) => i.str).join(" ").replace(/\s+/g, " ").trim();
      } catch {
        return "";
      }
    },
  }));

  useEffect(() => {
    let disposed = false;
    const load = async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;
        const data = new Uint8Array(await book.blob.arrayBuffer());
        const doc = await pdfjs.getDocument({ data }).promise;
        if (disposed) {
          void doc.loadingTask.destroy();
          return;
        }
        docRef.current = doc;
        setTotal(doc.numPages);
        setLoading(false);
        onTotal(doc.numPages);

        try {
          const outline = await doc.getOutline();
          if (outline?.length) {
            const items: PdfOutlineItem[] = [];
            for (const item of outline.slice(0, 60)) {
              let pageNumber = 1;
              try {
                const dest = typeof item.dest === "string" ? await doc.getDestination(item.dest) : item.dest;
                if (dest?.[0]) pageNumber = (await doc.getPageIndex(dest[0])) + 1;
              } catch {
                pageNumber = 1;
              }
              items.push({ label: item.title || "Bölüm", page: pageNumber, depth: 0 });
            }
            onOutline(items);
          } else {
            onOutline([]);
          }
        } catch {
          onOutline([]);
        }
      } catch {
        if (!disposed) {
          setError("Bu PDF açılamadı. Dosya şifreli veya bozuk olabilir.");
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      disposed = true;
      try {
        renderTaskRef.current?.cancel();
      } catch {
        /* ignore */
      }
      try {
        void docRef.current?.loadingTask?.destroy();
      } catch {
        /* ignore */
      }
      docRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id]);

  const [fitTick, setFitTick] = useState(0);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => setFitTick((t) => t + 1));
    });
    observer.observe(wrap);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      const doc = docRef.current;
      const canvas = canvasRef.current;
      const wrap = wrapRef.current;
      if (!doc || !canvas || !wrap) return;
      try {
        const pdfPage = await doc.getPage(page);
        if (cancelled) return;
        const base = pdfPage.getViewport({ scale: 1 });
        const wide = wrap.clientWidth >= 1024;
        const gutter = wrap.clientWidth < 640 ? 20 : 56;
        const maxWidth = 720;
        const availW = Math.max(
          220,
          Math.min(wrap.clientWidth - gutter * 2, maxWidth),
        );
        const availH = Math.max(220, wrap.clientHeight - gutter * 2);
        const widthFit = availW / base.width;
        const fit = wide
          ? Math.min(widthFit, availH / base.height)
          : widthFit;
        const viewport = pdfPage.getViewport({ scale: fit * zoom });
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        try {
          renderTaskRef.current?.cancel();
        } catch {
          /* ignore */
        }
        const task = pdfPage.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;

        const layer = textLayerRef.current;
        if (!layer || cancelled) return;
        const pdfjs = await import("pdfjs-dist");
        layer.replaceChildren();
        layer.style.width = `${Math.floor(viewport.width)}px`;
        layer.style.height = `${Math.floor(viewport.height)}px`;
        layer.style.setProperty("--scale-factor", String(viewport.scale));
        const textLayer = new pdfjs.TextLayer({
          textContentSource: pdfPage.streamTextContent(),
          container: layer,
          viewport,
        });
        await textLayer.render();
        applyPdfHighlights(layer, highlightsRef.current, page);

        const node = pageRef.current;
        const previous = lastPageRef.current;
        lastPageRef.current = page;
        if (node && previous !== page && !cancelled) {
          const forward = page > previous;
          node.animate(
            [
              { opacity: 0.55, transform: `translate3d(${forward ? 14 : -14}px, 0, 0)` },
              { opacity: 1, transform: "translate3d(0, 0, 0)" },
            ],
            { duration: 170, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          );
        }
      } catch {
        /* render cancelled */
      }
    };
    void render();
    return () => {
      cancelled = true;
    };
  }, [page, zoom, total, fitTick]);

  useEffect(() => {
    const layer = textLayerRef.current;
    if (!layer) return;
    applyPdfHighlights(layer, highlights, page);
  }, [highlights, page]);

  const reportSelection = useCallback(() => {
    window.setTimeout(() => {
      const text = window.getSelection()?.toString().replace(/\s+/g, " ").trim() ?? "";
      onSelect?.(text ? { text } : null);
    }, 0);
  }, [onSelect]);

  if (error) {
    return (
      <div className="grid h-full place-items-center p-8 text-center">
        <p className="max-w-sm text-sm" style={{ color: palette.muted }}>
          {error}
        </p>
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      className="h-full overflow-auto thin-scrollbar"
      style={{ background: palette.bg }}
    >
      <div className="flex min-h-full items-center justify-center px-3 py-6 sm:px-8 sm:py-10">
        {loading ? (
          <div
            className="grid h-64 w-full max-w-md animate-pulse place-items-center rounded-lg"
            style={{ background: palette.surface }}
          >
            <span className="text-xs" style={{ color: palette.muted }}>
              PDF hazırlanıyor...
            </span>
          </div>
        ) : (
          <div
            ref={pageRef}
            className="relative h-fit max-w-full rounded-[3px] shadow-[0_18px_50px_-20px_rgba(0,0,0,0.55)] ring-1 ring-black/5"
            onPointerUp={reportSelection}
          >
            <canvas
              ref={canvasRef}
              className="block h-fit max-w-full"
              style={{ filter: canvasFilter(palette) }}
            />
            <div ref={textLayerRef} className="pdf-text-layer" />
          </div>
        )}
      </div>
    </div>
  );
});
