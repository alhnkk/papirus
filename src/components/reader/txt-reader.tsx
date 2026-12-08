"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import type { AppSettings, Book, Highlight } from "@/lib/types";
import { resolveHighlightColor } from "@/lib/types";
import type { ReaderPalette } from "@/lib/reader-theme";
import { fontStack } from "@/lib/reader-theme";
import { withAlpha } from "@/lib/utils";

export type TxtHandle = {
  next: () => void;
  prev: () => void;
  seek: (percent: number) => void;
  getText: () => string;
};

type Props = {
  book: Book;
  settings: AppSettings;
  palette: ReaderPalette;
  highlights: Highlight[];
  onProgress: (percent: number) => void;
  onSelect: (selection: { text: string } | null) => void;
};

type Mark = { start: number; end: number; color: string };

function renderSegments(text: string, marks?: Mark[]): ReactNode {
  if (!marks?.length) return text;
  const sorted = [...marks].sort((a, b) => a.start - b.start);
  const nodes: ReactNode[] = [];
  let cursor = 0;
  sorted.forEach((mark, index) => {
    const start = Math.max(cursor, mark.start);
    const end = Math.min(text.length, mark.end);
    if (end <= start) return;
    if (start > cursor) nodes.push(text.slice(cursor, start));
    nodes.push(
      <mark
        key={index}
        style={{
          background: withAlpha(mark.color, 0.42),
          color: "inherit",
          borderRadius: 3,
          padding: "0 1px",
        }}
      >
        {text.slice(start, end)}
      </mark>,
    );
    cursor = end;
  });
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

export const TxtReader = forwardRef<TxtHandle, Props>(function TxtReader(
  { book, settings, palette, highlights, onProgress, onSelect },
  ref,
) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const restored = useRef(false);
  const targetRef = useRef<number | null>(null);

  const paragraphs = useMemo(() => {
    const raw = book.text ?? "";
    return raw
      .split(/\n{2,}|\r\n\r\n/)
      .map((p) => p.replace(/\s+/g, " ").trim())
      .filter(Boolean);
  }, [book.text]);

  const marks = useMemo(() => {
    const result = new Map<number, Mark[]>();
    if (!highlights.length || !paragraphs.length) return result;
    const bounds: { start: number; end: number }[] = [];
    let cursor = 0;
    paragraphs.forEach((p) => {
      bounds.push({ start: cursor, end: cursor + p.length });
      cursor += p.length + 2;
    });
    const full = paragraphs.join("\n\n");
    highlights.forEach((h) => {
      const needle = h.text.replace(/\s+/g, " ").trim();
      if (needle.length < 3) return;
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
      const color = resolveHighlightColor(h.color);
      bounds.forEach((bound, index) => {
        if (to <= bound.start || from >= bound.end) return;
        const start = Math.max(0, from - bound.start);
        const end = Math.min(bound.end - bound.start, to - bound.start);
        if (end <= start) return;
        const list = result.get(index) ?? [];
        list.push({ start, end, color });
        result.set(index, list);
      });
    });
    return result;
  }, [highlights, paragraphs]);

  const step = (direction: 1 | -1) => {
    const el = scrollRef.current;
    if (!el) return;
    const max = Math.max(0, el.scrollHeight - el.clientHeight);
    const base = targetRef.current ?? el.scrollTop;
    const target = Math.min(max, Math.max(0, base + direction * el.clientHeight * 0.9));
    targetRef.current = target;
    el.scrollTo({ top: target, behavior: "smooth" });
  };

  useImperativeHandle(ref, () => ({
    next: () => step(1),
    prev: () => step(-1),
    seek: (percent: number) => {
      const el = scrollRef.current;
      if (!el) return;
      targetRef.current = null;
      el.scrollTo({
        top: Math.min(1, Math.max(0, percent)) * (el.scrollHeight - el.clientHeight),
        behavior: "auto",
      });
    },
    getText: () => book.text ?? "",
  }));

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    restored.current = false;
  }, [book.id]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || restored.current) return;
    if (book.progress <= 0.001) {
      restored.current = true;
      return;
    }
    let frame = 0;
    let tries = 0;
    const apply = () => {
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 0 && tries < 20) {
        tries += 1;
        frame = window.requestAnimationFrame(apply);
        return;
      }
      el.scrollTop = book.progress * max;
      restored.current = true;
    };
    frame = window.requestAnimationFrame(() => {
      frame = window.requestAnimationFrame(apply);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [book.id, book.progress]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const max = el.scrollHeight - el.clientHeight;
        const percent = max > 0 ? el.scrollTop / max : 0;
        onProgress(Math.min(1, Math.max(0, percent)));
        if (targetRef.current !== null && Math.abs(el.scrollTop - targetRef.current) < 2) {
          targetRef.current = null;
        }
      });
    };
    const resetTarget = () => {
      targetRef.current = null;
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("wheel", resetTarget, { passive: true });
    el.addEventListener("touchstart", resetTarget, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", resetTarget);
      el.removeEventListener("touchstart", resetTarget);
      cancelAnimationFrame(frame);
    };
  }, [onProgress]);

  return (
    <div
      ref={scrollRef}
      className="h-full overflow-y-auto thin-scrollbar"
      style={{ background: palette.bg }}
      onMouseUp={() => {
        const text = window.getSelection()?.toString().trim() ?? "";
        onSelect(text.length > 2 ? { text } : null);
      }}
    >
      <article
        className="mx-auto max-w-2xl pb-24 pt-8"
        style={{
          color: palette.fg,
          fontFamily: fontStack(settings.fontFamily),
          fontSize: `${settings.fontSize}px`,
          lineHeight: settings.lineHeight,
          textAlign: settings.textAlign,
          paddingLeft: `${settings.margin}%`,
          paddingRight: `${settings.margin}%`,
        }}
      >
        <h1 className="mb-1 font-serif text-2xl font-semibold" style={{ color: palette.fg }}>
          {book.title}
        </h1>
        <p className="mb-8 text-xs uppercase tracking-[0.2em]" style={{ color: palette.muted }}>
          {book.author}
        </p>
        {paragraphs.map((p, i) => (
          <p key={i} className="mb-4" style={{ textIndent: settings.textAlign === "justify" ? "1.4em" : 0 }}>
            {renderSegments(p, marks.get(i))}
          </p>
        ))}
      </article>
    </div>
  );
});
