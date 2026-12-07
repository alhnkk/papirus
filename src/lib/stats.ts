"use client";

import { useMemo } from "react";
import { useSessions } from "./library";
import type { ReadingSession } from "./types";
import { dayKeyOffset, todayKey } from "./utils";

export type DayBucket = { key: string; label: string; seconds: number };

const DAY_LABELS = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

export function computeStats(sessions: ReadingSession[]) {
  const byDay = new Map<string, number>();
  const byBook = new Map<string, number>();
  let total = 0;

  for (const s of sessions) {
    byDay.set(s.date, (byDay.get(s.date) ?? 0) + s.seconds);
    byBook.set(s.bookId, (byBook.get(s.bookId) ?? 0) + s.seconds);
    total += s.seconds;
  }

  const week: DayBucket[] = [];
  for (let i = 6; i >= 0; i--) {
    const key = dayKeyOffset(-i);
    const d = new Date();
    d.setDate(d.getDate() - i);
    week.push({ key, label: DAY_LABELS[d.getDay()], seconds: byDay.get(key) ?? 0 });
  }

  const today = byDay.get(todayKey()) ?? 0;
  const weekTotal = week.reduce((acc, d) => acc + d.seconds, 0);

  let streak = 0;
  let cursor = 0;
  if (!(byDay.get(dayKeyOffset(0)) ?? 0)) cursor = -1;
  while ((byDay.get(dayKeyOffset(cursor)) ?? 0) > 0) {
    streak += 1;
    cursor -= 1;
  }

  const activeDays = byDay.size;
  const bestDay = Math.max(0, ...Array.from(byDay.values()));

  return {
    total,
    today,
    week,
    weekTotal,
    streak,
    activeDays,
    bestDay,
    byBook,
    byDay,
  };
}

export function useReadingStats() {
  const sessions = useSessions();
  return useMemo(() => computeStats(sessions ?? []), [sessions]);
}
