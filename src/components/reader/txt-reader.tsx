"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import type { AppSettings, Book } from "@/lib/types";
import type { ReaderPalette } from "@/lib/reader-theme";
import { fontStack } from "@/lib/reader-theme";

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
  onProgress: (percent: number) => void;
  onSelect: (selection: { text: string } | null) => void;
};

export const TxtReader = forwardRef<TxtHandle, Props>(function TxtReader(
  { book, settings, palette, onProgress, onSelect },
  ref,
) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const restored = useRef(false);

  const paragraphs = useMemo(() => {
    const raw = book.text ?? "";
    return raw
      .split(/\n{2,}|\r\n\r\n/)
      .map((p) => p.replace(/\s+/g, " ").trim())
      .filter(Boolean);
  }, [book.text]);

  useImperativeHandle(ref, () => ({
    next: () => {
      const el = scrollRef.current;
      if (el) el.scrollBy({ top: el.clientHeight * 0.9, behavior: "smooth" });
    },
    prev: () => {
      const el = scrollRef.current;
      if (el) el.scrollBy({ top: -el.clientHeight * 0.9, behavior: "smooth" });
    },
    seek: (percent: number) => {
      const el = scrollRef.current;
      if (!el) return;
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
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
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
            {p}
          </p>
        ))}
      </article>
    </div>
  );
});
