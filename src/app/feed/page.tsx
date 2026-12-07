"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookOpen, Highlighter, Quote, Search, Trash2 } from "lucide-react";
import { BookCover } from "@/components/library/book-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBooks, useHighlights, removeHighlight } from "@/lib/library";
import { cn, relativeDate } from "@/lib/utils";

export default function FeedPage() {
  const highlights = useHighlights();
  const books = useBooks() ?? [];
  const [query, setQuery] = useState("");
  const [bookFilter, setBookFilter] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr-TR");
    return (highlights ?? []).filter((h) => {
      if (bookFilter && h.bookId !== bookFilter) return false;
      if (!q) return true;
      const book = books.find((b) => b.id === h.bookId);
      return `${h.text} ${h.note ?? ""} ${book?.title ?? ""}`
        .toLocaleLowerCase("tr-TR")
        .includes(q);
    });
  }, [highlights, query, bookFilter, books]);

  const withHighlights = books.filter((b) =>
    (highlights ?? []).some((h) => h.bookId === b.id),
  );

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:py-10">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          Alıntı akışı
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight">Akış</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          İşaretlediğin cümleler, tekrar okumaya değer olanlar.
        </p>
      </header>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Alıntılarda ara…"
            className="pl-9"
          />
        </div>
        <Badge variant="outline" className="w-fit gap-1">
          <Highlighter className="size-3" /> {filtered.length} alıntı
        </Badge>
      </div>

      {withHighlights.length > 0 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setBookFilter(null)}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-[12px] font-medium transition",
              !bookFilter
                ? "bg-foreground text-background"
                : "bg-secondary/70 text-muted-foreground",
            )}
          >
            Tümü
          </button>
          {withHighlights.map((b) => (
            <button
              key={b.id}
              onClick={() => setBookFilter(bookFilter === b.id ? null : b.id)}
              className={cn(
                "max-w-40 shrink-0 truncate rounded-full px-3 py-1.5 text-[12px] font-medium transition",
                bookFilter === b.id
                  ? "bg-foreground text-background"
                  : "bg-secondary/70 text-muted-foreground",
              )}
            >
              {b.title}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-secondary">
            <Quote className="size-6 text-primary" />
          </div>
          <h2 className="mt-4 font-serif text-xl font-semibold">
            {(highlights ?? []).length === 0 ? "Akışın henüz sessiz" : "Sonuç yok"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
            {(highlights ?? []).length === 0
              ? "Okurken bir cümleyi seç, rengini seç. Alıntıların burada birikir."
              : "Arama veya kitap filtresini değiştirmeyi dene."}
          </p>
          {(highlights ?? []).length === 0 && books.length > 0 && (
            <Button asChild className="mt-5">
              <Link href={`/reader?id=${books[0].id}`}>
                <BookOpen className="size-4" /> Okumaya başla
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {filtered.map((h) => {
            const book = books.find((b) => b.id === h.bookId);
            return (
              <article
                key={h.id}
                className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-5 shadow-soft transition hover:border-primary/30"
              >
                <span
                  className="absolute inset-y-0 left-0 w-1"
                  style={{ background: h.color }}
                />
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {book && (
                      <Link href={`/reader?id=${book.id}`} className="w-7 shrink-0">
                        <BookCover book={book} compact />
                      </Link>
                    )}
                    <div className="min-w-0">
                      <Link
                        href={book ? `/reader?id=${book.id}` : "#"}
                        className="block truncate text-[12px] font-semibold hover:text-primary"
                      >
                        {book?.title ?? "Bilinmeyen kitap"}
                      </Link>
                      <p className="truncate text-[10px] uppercase tracking-wider text-muted-foreground">
                        {h.chapter ? `${h.chapter} · ` : ""}
                        %{Math.round(h.percent * 100)} · {relativeDate(h.createdAt)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => void removeHighlight(h.id)}
                    className="rounded-lg p-1.5 text-muted-foreground opacity-0 transition hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                    aria-label="Alıntıyı sil"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>

                <blockquote className="mt-3 font-serif text-[17px] leading-relaxed text-balance">
                  <span className="mr-1 text-2xl leading-none text-primary/40">“</span>
                  {h.text}
                </blockquote>

                {h.note && (
                  <p className="mt-3 rounded-xl bg-secondary/60 px-3 py-2 text-[13px] leading-relaxed text-muted-foreground">
                    {h.note}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
