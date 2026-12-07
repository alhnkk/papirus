"use client";

import { cn, hashString, initials } from "@/lib/utils";
import type { Book } from "@/lib/types";

const PALETTES = [
  ["#0f766e", "#0b3b38", "#5eead4"],
  ["#b45309", "#5c2410", "#fcd34d"],
  ["#4338ca", "#241f5e", "#a5b4fc"],
  ["#be123c", "#5f0f22", "#fda4af"],
  ["#0369a1", "#082f49", "#7dd3fc"],
  ["#4d7c0f", "#243c0a", "#bef264"],
  ["#7e22ce", "#3b0a5c", "#d8b4fe"],
  ["#1f2937", "#0b1220", "#cbd5e1"],
];

export function BookCover({
  book,
  className,
  compact = false,
}: {
  book: Book;
  className?: string;
  compact?: boolean;
}) {
  const seed = hashString(`${book.title}·${book.author}`);
  const [from, to, accent] = PALETTES[seed % PALETTES.length];
  const angle = 135 + (seed % 5) * 12;

  return (
    <div
      className={cn(
        "relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-secondary shadow-[0_10px_30px_-14px_rgba(0,0,0,0.55)]",
        className,
      )}
    >
      {book.cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={book.cover}
          alt={`${book.title} kapağı`}
          className="size-full object-cover"
          loading="lazy"
        />
      ) : compact ? (
        <div
          className="grid size-full place-items-center"
          style={{ background: `linear-gradient(${angle}deg, ${from}, ${to})` }}
        >
          <span className="font-serif text-[11px] font-semibold tracking-wide text-white/85">
            {initials(book.title)}
          </span>
        </div>
      ) : (
        <div
          className="flex size-full flex-col justify-between p-3 text-white"
          style={{ background: `linear-gradient(${angle}deg, ${from}, ${to})` }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.55]"
            style={{
              background: `radial-gradient(120% 80% at 82% 8%, ${accent}33, transparent 62%)`,
            }}
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.16] mix-blend-overlay"
            style={{
              backgroundImage:
                "repeating-linear-gradient(115deg, rgba(255,255,255,0.5) 0 1px, transparent 1px 7px)",
            }}
          />
          <div className="pointer-events-none absolute inset-[7px] rounded-[7px] border border-white/20" />

          <div className="relative flex items-center justify-between">
            <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.16em] text-white/85 backdrop-blur-sm">
              {book.format}
            </span>
            <span
              className="font-serif text-[10px] font-semibold tracking-[0.18em]"
              style={{ color: accent }}
            >
              {initials(book.author)}
            </span>
          </div>

          <div className="relative">
            <p className="font-serif text-[13px] font-semibold leading-[1.25] text-balance line-clamp-4 drop-shadow-sm">
              {book.title}
            </p>
            <div
              className="mt-2 h-px w-7"
              style={{ background: accent, opacity: 0.85 }}
            />
            <p className="mt-1.5 text-[9px] uppercase tracking-[0.14em] text-white/70 line-clamp-1">
              {book.author}
            </p>
          </div>

          <div className="relative flex items-end justify-between">
            <span className="text-[7px] uppercase tracking-[0.22em] text-white/45">
              Papirus
            </span>
            <span
              className="size-1.5 rounded-full"
              style={{ background: accent, opacity: 0.9 }}
            />
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/5" />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-gradient-to-r from-black/25 to-transparent" />
    </div>
  );
}
