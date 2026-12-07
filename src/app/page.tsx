"use client";

import Link from "next/link";
import { ArrowRight, BookMarked, Flame, Plus, Timer } from "lucide-react";
import { Aurora, Spotlight } from "@/components/magic/effects";
import { BookCover } from "@/components/library/book-cover";
import { LibraryView } from "@/components/library/library-view";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/progress";
import { useBooks, useCollections } from "@/lib/library";
import { useReadingStats } from "@/lib/stats";
import { useSettings } from "@/lib/settings";
import { openImportDialog } from "@/lib/events";
import { formatDuration } from "@/lib/utils";

function greeting() {
  const h = new Date().getHours();
  if (h < 6) return "İyi geceler";
  if (h < 12) return "Günaydın";
  if (h < 18) return "İyi günler";
  return "İyi akşamlar";
}

export default function LibraryPage() {
  const books = useBooks();
  const collections = useCollections();
  const stats = useReadingStats();
  const { settings } = useSettings();

  const list = books ?? [];
  const reading = list
    .filter((b) => b.progress > 0.001 && b.progress < 0.995)
    .sort((a, b) => (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0))[0];
  const finished = list.filter((b) => b.status === "finished" || b.progress >= 0.995).length;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-card p-6 shadow-soft sm:p-8">
        <Aurora className="opacity-70" />
        <Spotlight />
        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
            {new Date().toLocaleDateString("tr-TR", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {greeting()}, {settings.displayName}
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {stats.today > 0
              ? `Bugün ${formatDuration(stats.today)} okudun. Kaldığın yerden devam etmek için mükemmel bir an.`
              : "Bugün henüz okumadın. Birkaç sayfa, günün geri kalanını değiştirebilir."}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Button onClick={openImportDialog}>
              <Plus className="size-4" /> Kitap ekle
            </Button>
            {reading && (
              <Button variant="outline" asChild>
                <Link href={`/reader?id=${reading.id}`}>
                  Okumaya devam et <ArrowRight className="size-4" />
                </Link>
              </Button>
            )}
          </div>

          <dl className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: "Seri", value: `${stats.streak} gün`, icon: Flame },
              { label: "Bugün", value: `${Math.round(stats.today / 60)} dk`, icon: Timer },
              { label: "Kitap", value: `${list.length}`, icon: BookMarked },
              { label: "Bitirilen", value: `${finished}`, icon: BookMarked },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-border/60 bg-background/60 px-3 py-2.5 backdrop-blur"
              >
                <dt className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <item.icon className="size-3" /> {item.label}
                </dt>
                <dd className="mt-0.5 font-serif text-lg font-semibold tabular-nums">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {reading && (
        <section className="mt-5">
          <Link
            href={`/reader?id=${reading.id}`}
            className="group flex items-center gap-4 rounded-3xl border border-border/70 bg-card p-4 shadow-soft transition hover:border-primary/40 sm:gap-6 sm:p-5"
          >
            <div className="w-16 shrink-0 sm:w-20">
              <BookCover book={reading} compact />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
                Kaldığın yer
              </p>
              <h2 className="mt-1 truncate font-serif text-lg font-semibold sm:text-xl">
                {reading.title}
              </h2>
              <p className="truncate text-xs text-muted-foreground">{reading.author}</p>
              <div className="mt-3 flex items-center gap-3">
                <Progress value={reading.progress * 100} className="max-w-xs" />
                <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                  %{Math.round(reading.progress * 100)}
                </span>
              </div>
            </div>
            <span className="hidden size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition group-hover:scale-105 sm:grid">
              <ArrowRight className="size-5" />
            </span>
          </Link>
        </section>
      )}

      {books === undefined ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[2/3] w-full" />
          ))}
        </div>
      ) : (
        <LibraryView
          books={list}
          collections={collections ?? []}
          onImport={openImportDialog}
        />
      )}
    </div>
  );
}
