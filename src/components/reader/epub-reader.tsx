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
import type { AppSettings } from "@/lib/types";
import { resolveHighlightColor } from "@/lib/types";
import type { ReaderPalette } from "@/lib/reader-theme";
import { fontStack } from "@/lib/reader-theme";
import { attachTapSwipe, isInteractiveTarget } from "@/lib/gesture";

export type EpubHandle = {
  next: () => void;
  prev: () => void;
  goTo: (target: string) => void;
  seek: (percent: number) => void;
  getText: () => string;
  addHighlight: (cfi: string, color: string) => void;
  removeHighlight: (cfi: string) => void;
};

export type TocItem = { label: string; href: string; depth: number };

type Props = {
  book: Book;
  settings: AppSettings;
  palette: ReaderPalette;
  highlights: Highlight[];
  onProgress: (percent: number, cfi: string, chapter?: string) => void;
  onToc: (items: TocItem[]) => void;
  onSelect: (selection: { cfi: string; text: string } | null) => void;
  onGesture?: (gesture: { type: "tap" } | { type: "swipe"; direction: "next" | "prev" }) => void;
  onReady?: () => void;
};

export const EpubReader = forwardRef<EpubHandle, Props>(function EpubReader(
  { book, settings, palette, highlights, onProgress, onToc, onSelect, onGesture, onReady },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const renditionRef = useRef<any>(null);
  const bookRef = useRef<any>(null);
  const tocRef = useRef<TocItem[]>([]);
  const appliedRef = useRef<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const callbacks = useRef({ onProgress, onToc, onSelect, onGesture, onReady });
  callbacks.current = { onProgress, onToc, onSelect, onGesture, onReady };

  const applyTheme = useCallback(
    (rendition: any, next: AppSettings, colors: ReaderPalette) => {
      try {
        rendition.themes.default({
          "html, body": {
            background: `${colors.bg} !important`,
            color: `${colors.fg} !important`,
          },
          body: {
            "font-family": `${fontStack(next.fontFamily)} !important`,
            "line-height": `${next.lineHeight} !important`,
            "text-align": `${next.textAlign} !important`,
            padding: `0 ${next.margin}% !important`,
          },
          "p, div, span, li, h1, h2, h3, h4, h5, h6, blockquote": {
            color: "inherit !important",
            "background-color": "transparent !important",
          },
          a: { color: `${colors.accent} !important` },
          "::selection": {
            background: `${colors.accent}55 !important`,
          },
          "svg.papirus-hl": {
            "mix-blend-mode": "multiply",
          },
        });
        rendition.themes.fontSize(`${next.fontSize}px`);
      } catch {
        /* theme apply failed */
      }
    },
    [],
  );

  const animateTurn = useCallback((direction: 1 | -1) => {
    const node = hostRef.current;
    if (!node) return;
    node.animate(
      [
        { opacity: 0.6, transform: `translate3d(${direction * 16}px, 0, 0)` },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      { duration: 170, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }, []);

  const turn = useCallback(
    (direction: 1 | -1) => {
      const rendition = renditionRef.current;
      if (!rendition) return;
      let nav: unknown;
      try {
        nav = direction === 1 ? rendition.next() : rendition.prev();
      } catch {
        return;
      }
      Promise.resolve(nav)
        .catch(() => undefined)
        .then(() => animateTurn(direction));
    },
    [animateTurn],
  );

  useImperativeHandle(ref, () => ({
    next: () => turn(1),
    prev: () => turn(-1),
    goTo: (target: string) => renditionRef.current?.display(target),
    seek: (percent: number) => {
      try {
        const cfi = bookRef.current?.locations?.cfiFromPercentage?.(percent);
        if (cfi) renditionRef.current?.display(cfi);
      } catch {
        /* locations not ready */
      }
    },
    getText: () => {
      const contents = renditionRef.current?.getContents?.() ?? [];
      return contents
        .map((c: any) => c?.document?.body?.innerText ?? "")
        .join("\n\n")
        .trim();
    },
    addHighlight: (cfi: string, color: string) => {
      try {
        renditionRef.current?.annotations.highlight(cfi, {}, undefined, "papirus-hl", {
          fill: resolveHighlightColor(color),
          "fill-opacity": "0.42",
        });
        appliedRef.current.add(cfi);
      } catch {
        /* invalid cfi */
      }
    },
    removeHighlight: (cfi: string) => {
      try {
        renditionRef.current?.annotations.remove(cfi, "highlight");
      } catch {
        /* ignore */
      }
    },
  }));

  useEffect(() => {
    let disposed = false;
    let epubBook: any = null;
    let rendition: any = null;

    const boot = async () => {
      if (!hostRef.current) return;
      const ePub = (await import("epubjs")).default;
      const buffer = await book.blob.arrayBuffer();
      if (disposed) return;

      epubBook = ePub(buffer);
      bookRef.current = epubBook;
      await epubBook.ready;
      if (disposed || !hostRef.current) return;

      rendition = epubBook.renderTo(hostRef.current, {
        width: "100%",
        height: "100%",
        flow: settings.flow === "paginated" ? "paginated" : "scrolled-doc",
        spread: "none",
        allowScriptedContent: false,
      });
      renditionRef.current = rendition;

      rendition.on("relocated", (location: any) => {
        const start = location?.start;
        if (!start) return;
        let percent = start.percentage ?? 0;
        try {
          if (epubBook.locations?.length()) {
            percent = epubBook.locations.percentageFromCfi(start.cfi) ?? percent;
          }
        } catch {
          /* locations not ready */
        }
        const chapter = tocRef.current.find((t) => start.href?.includes(t.href.split("#")[0]));
        callbacks.current.onProgress(percent, start.cfi, chapter?.label);
      });

      rendition.on("selected", (cfiRange: string, contents: any) => {
        const text = contents?.window?.getSelection?.()?.toString?.()?.trim() ?? "";
        if (text) callbacks.current.onSelect({ cfi: cfiRange, text });
      });

      rendition.on("rendered", (_section: any, view: any) => {
        applyTheme(rendition, settings, palette);
        const doc = view?.document as Document | undefined;
        if (!doc) return;
        if (!doc.getElementById("papirus-font")) {
          const style = doc.createElement("style");
          style.id = "papirus-font";
          const base = window.location.origin;
          style.textContent = [
            `@font-face{font-family:"Literata";font-style:normal;font-weight:400 700;font-display:swap;src:url("${base}/fonts/literata-400-normal-latin-ext.woff2") format("woff2");}`,
            `@font-face{font-family:"Literata";font-style:normal;font-weight:400 700;font-display:swap;src:url("${base}/fonts/literata-400-normal-latin.woff2") format("woff2");}`,
            `@font-face{font-family:"Literata";font-style:italic;font-weight:400 700;font-display:swap;src:url("${base}/fonts/literata-400-italic-latin-ext.woff2") format("woff2");}`,
            `@font-face{font-family:"Literata";font-style:italic;font-weight:400 700;font-display:swap;src:url("${base}/fonts/literata-400-italic-latin.woff2") format("woff2");}`,
          ].join("\n");
          doc.head?.appendChild(style);
        }
        if ((doc as any).__papirusGesture) return;
        (doc as any).__papirusGesture = true;
        attachTapSwipe(
          doc,
          {
            onTap: () => undefined,
            onSwipe: (direction) =>
              callbacks.current.onGesture?.({ type: "swipe", direction }),
          },
          (event) => {
            if (isInteractiveTarget(event)) return true;
            if (doc.getSelection()?.toString()) return true;
            return false;
          },
        );
      });

      try {
        await rendition.display(book.location || undefined);
      } catch {
        await rendition.display();
      }
      if (disposed) return;

      highlights.forEach((h) => {
        if (!h.cfi) return;
        try {
          rendition.annotations.highlight(h.cfi, { id: h.id }, undefined, "papirus-hl", {
            fill: resolveHighlightColor(h.color),
            "fill-opacity": "0.42",
          });
          appliedRef.current.add(h.cfi);
        } catch {
          /* skip broken cfi */
        }
      });

      setReady(true);
      callbacks.current.onReady?.();

      try {
        const nav = await epubBook.loaded.navigation;
        const items: TocItem[] = (nav?.toc ?? []).map((item: any, index: number) => ({
          label: item.label?.trim() || `Bölüm ${index + 1}`,
          href: item.href,
          depth: item.level ?? 0,
        }));
        tocRef.current = items;
        callbacks.current.onToc(items);
      } catch {
        callbacks.current.onToc([]);
      }

      try {
        await epubBook.locations.generate(1200);
        if (disposed) return;
        const current = rendition.currentLocation?.();
        if (current?.start?.cfi) {
          const percent = epubBook.locations.percentageFromCfi(current.start.cfi);
          callbacks.current.onProgress(
            percent ?? current.start.percentage ?? 0,
            current.start.cfi,
          );
        }
      } catch {
        /* locations optional */
      }
    };

    void boot();

    return () => {
      disposed = true;
      try {
        rendition?.destroy();
      } catch {
        /* ignore */
      }
      try {
        epubBook?.destroy();
      } catch {
        /* ignore */
      }
      renditionRef.current = null;
      bookRef.current = null;
      appliedRef.current.clear();
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id]);

  useEffect(() => {
    const rendition = renditionRef.current;
    if (!rendition || !ready) return;
    applyTheme(rendition, settings, palette);
  }, [applyTheme, palette, ready, settings]);

  useEffect(() => {
    const rendition = renditionRef.current;
    if (!rendition || !ready) return;
    try {
      rendition.flow(settings.flow === "paginated" ? "paginated" : "scrolled-doc");
    } catch {
      /* flow change failed */
    }
  }, [ready, settings.flow]);

  useEffect(() => {
    const rendition = renditionRef.current;
    if (!rendition || !ready) return;
    const current = new Set(highlights.map((h) => h.cfi).filter(Boolean) as string[]);
    appliedRef.current.forEach((cfi) => {
      if (!current.has(cfi)) {
        try {
          rendition.annotations.remove(cfi, "highlight");
        } catch {
          /* ignore */
        }
        appliedRef.current.delete(cfi);
      }
    });
    highlights.forEach((h) => {
      if (!h.cfi || appliedRef.current.has(h.cfi)) return;
      try {
        rendition.annotations.highlight(h.cfi, { id: h.id }, undefined, "papirus-hl", {
          fill: h.color,
          "fill-opacity": "0.38",
        });
        appliedRef.current.add(h.cfi);
      } catch {
        /* skip broken cfi */
      }
    });
  }, [highlights, ready]);

  useEffect(() => {
    const rendition = renditionRef.current;
    if (!rendition) return;
    const rules: Record<string, Record<string, string>> = {
      body: {
        background: palette.bg,
        color: palette.fg,
        "font-family": fontStack(settings.fontFamily),
        "line-height": String(settings.lineHeight),
        "text-align": settings.textAlign,
        padding: `${settings.margin}% ${settings.margin + 2}%`,
      },
      "p, li, div": {
        "line-height": String(settings.lineHeight),
      },
      "h1, h2, h3, h4": {
        color: palette.fg,
        "font-family": fontStack(settings.fontFamily),
        "line-height": "1.25",
      },
      a: { color: palette.accent },
      "::selection": { background: `${palette.accent}44` },
      img: { "max-width": "100%", height: "auto" },
      "p:first-of-type::first-letter": {},
    };
    try {
      rendition.themes.register("papirus", rules);
      rendition.themes.select("papirus");
      rendition.themes.fontSize(`${settings.fontSize}px`);
      rendition.themes.override("line-height", String(settings.lineHeight));
      rendition.themes.override("text-align", settings.textAlign);
      rendition.themes.override("padding", `${settings.margin}% ${settings.margin + 2}%`);
    } catch {
      /* theme errors are non-fatal */
    }
  }, [palette, settings.fontFamily, settings.fontSize, settings.lineHeight, settings.textAlign, settings.margin]);

  useEffect(() => {
    const rendition = renditionRef.current;
    if (!rendition) return;
    try {
      rendition.flow(settings.flow === "paginated" ? "paginated" : "scrolled-doc");
    } catch {
      /* ignore */
    }
  }, [settings.flow]);

  return <div ref={hostRef} className="size-full" />;
});
