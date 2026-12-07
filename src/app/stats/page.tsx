"use client";

import Link from "next/link";
import { BookOpen, CalendarDays, Flame, Target, Timer, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { BookCover } from "@/components/library/book-cover";
import { NumberTicker } from "@/components/magic/effects";
import { useBooks } from "@/lib/library";
import { useReadingStats } from "@/lib/stats";
import { useSettings } from "@/lib/settings";
import { cn, dayKeyOffset, formatDuration } from "@/lib/utils";

export default function StatsPage() {
  const stats = useReadingStats();
  const books = useBooks() ?? [];
  const { settings } = useSettings();

  const goalSeconds = settings.dailyGoalMinutes * 60;
  const goalPercent = goalSeconds ? Math.min(100, (stats.today / goalSeconds) * 100) : 0;
  const maxDay = Math.max(1, ...stats.week.map((d) => d.seconds));
  const avg = stats.activeDays ? stats.total / stats.activeDays : 0;

  const topBooks = [...stats.byBook.entries()]
    .map(([bookId, seconds]) => ({ book: books.find((b) => b.id === bookId), seconds }))
    .filter((x) => x.book)
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 4);

  const heat = Array.from({ length: 56 }).map((_, i) => {
    const key = dayKeyOffset(i - 55);
    return { key, seconds: stats.byDay.get(key) ?? 0 };
  });
  const heatMax = Math.max(1, ...heat.map((h) => h.seconds));

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          Okuma alışkanlığın
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight">İstatistik</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Her sayfa sayılır. Cihazında tutulan okuma kayıtlarından hesaplanır.
        </p>
      </header>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="relative overflow-hidden p-5 md:col-span-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Bugün</p>
              <p className="mt-1 font-serif text-3xl font-semibold tabular-nums">
                <NumberTicker value={Math.round(stats.today / 60)} />
                <span className="ml-1 text-sm font-normal text-muted-foreground">dk</span>
              </p>
            </div>
            <div className="relative grid size-20 place-items-center">
              <svg viewBox="0 0 80 80" className="absolute size-20 -rotate-90">
                <circle cx="40" cy="40" r="34" fill="none" strokeWidth="7" className="stroke-secondary" />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 34}
                  strokeDashoffset={2 * Math.PI * 34 * (1 - goalPercent / 100)}
                  className="stroke-primary transition-[stroke-dashoffset] duration-1000"
                />
              </svg>
              <Target className="size-5 text-primary" />
            </div>
          </div>
          <p className="mt-3 text-[12px] text-muted-foreground">
            Hedefin {settings.dailyGoalMinutes} dk · %{Math.round(goalPercent)} tamamlandı
          </p>
          <Progress value={goalPercent} className="mt-2" />
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted-foreground">
            <Flame className="size-3.5 text-accent" /> Seri
          </div>
          <p className="mt-1 font-serif text-3xl font-semibold tabular-nums">
            <NumberTicker value={stats.streak} />
            <span className="ml-1 text-sm font-normal text-muted-foreground">gün</span>
          </p>
          <p className="mt-3 text-[12px] text-muted-foreground">
            {stats.streak > 0
              ? "Seriyi bozmamak için bugün de birkaç sayfa oku."
              : "Bugün ilk sayfayı çevirerek yeni bir seri başlat."}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted-foreground">
            <Timer className="size-3.5 text-primary" /> Toplam süre
          </div>
          <p className="mt-1 font-serif text-3xl font-semibold tabular-nums">
            {stats.total >= 3600 ? (
              <>
                {Math.round(stats.total / 3600)}
                <span className="ml-1 text-sm font-normal text-muted-foreground">sa</span>
              </>
            ) : (
              <>
                {Math.round(stats.total / 60)}
                <span className="ml-1 text-sm font-normal text-muted-foreground">dk</span>
              </>
            )}
          </p>
          <p className="mt-3 text-[12px] text-muted-foreground">
            {stats.activeDays} aktif gün · ortalama {formatDuration(avg)}/gün
          </p>
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <TrendingUp className="size-4 text-primary" /> Son 7 gün
          </h2>
          <span className="text-[11px] text-muted-foreground">
            {formatDuration(stats.weekTotal)} toplam
          </span>
        </div>
        <div className="mt-5 flex h-40 items-end gap-2 sm:gap-4">
          {stats.week.map((day) => {
            const h = day.seconds > 0 ? Math.max(6, (day.seconds / maxDay) * 100) : 2;
            const isToday = day.key === dayKeyOffset(0);
            return (
              <div key={day.key} className="group flex flex-1 flex-col items-center gap-2">
                <span className="text-[10px] tabular-nums text-muted-foreground opacity-0 transition group-hover:opacity-100">
                  {Math.round(day.seconds / 60)} dk
                </span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className={cn(
                      "w-full rounded-t-lg transition-all duration-700",
                      isToday
                        ? "bg-gradient-to-t from-primary to-emerald-400"
                        : "bg-primary/25 group-hover:bg-primary/45",
                    )}
                    style={{ height: `${h}%` }}
                  />
                </div>
                <span
                  className={cn(
                    "text-[10px] font-medium",
                    isToday ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <CalendarDays className="size-4 text-primary" /> Son 8 hafta
          </h2>
          <div className="mt-4 grid grid-flow-col grid-rows-7 gap-1.5">
            {heat.map((cell) => {
              const intensity = cell.seconds / heatMax;
              return (
                <div
                  key={cell.key}
                  title={`${cell.key} · ${Math.round(cell.seconds / 60)} dk`}
                  className="aspect-square rounded-[3px] transition hover:ring-2 hover:ring-primary/40"
                  style={{
                    background:
                      cell.seconds > 0
                        ? `color-mix(in oklab, var(--primary) ${18 + intensity * 82}%, transparent)`
                        : "var(--secondary)",
                  }}
                />
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-muted-foreground">
            az
            {[0.15, 0.35, 0.6, 0.85, 1].map((v) => (
              <span
                key={v}
                className="size-2.5 rounded-[2px]"
                style={{
                  background: `color-mix(in oklab, var(--primary) ${18 + v * 82}%, transparent)`,
                }}
              />
            ))}
            çok
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <BookOpen className="size-4 text-primary" /> En çok okunanlar
          </h2>
          {topBooks.length === 0 ? (
            <p className="mt-4 rounded-xl bg-secondary/60 p-4 text-[12px] text-muted-foreground">
              Henüz okuma kaydı yok. Bir kitap aç, süre otomatik işlenir.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {topBooks.map(({ book, seconds }) => (
                <li key={book!.id} className="flex items-center gap-3">
                  <Link href={`/reader?id=${book!.id}`} className="w-8 shrink-0">
                    <BookCover book={book!} compact />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">{book!.title}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Progress
                        value={(seconds / (topBooks[0]?.seconds || 1)) * 100}
                        className="h-1"
                      />
                      <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
                        {formatDuration(seconds)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
