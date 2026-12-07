"use client";

import { useEffect } from "react";
import { addSession } from "@/lib/library";
import { todayKey } from "@/lib/utils";

export function useReadingTimer(bookId: string, active: boolean) {
  useEffect(() => {
    if (!active || !bookId) return;
    let last = Date.now();
    let acc = 0;
    let stopped = false;

    const flush = async (force = false) => {
      const now = Date.now();
      const delta = Math.round((now - last) / 1000);
      last = now;
      if (delta <= 0 || delta > 180) return;
      acc += delta;
      if (acc < 20 && !force) return;
      const seconds = acc;
      acc = 0;
      if (seconds < 5) return;
      try {
        await addSession({
          bookId,
          date: todayKey(),
          seconds,
          startedAt: now - seconds * 1000,
          endedAt: now,
        });
      } catch {
        /* ignore quota errors */
      }
    };

    const interval = window.setInterval(() => void flush(), 15000);

    const onVisibility = () => {
      if (document.hidden) {
        void flush(true);
      } else {
        last = Date.now();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", () => void flush(true));

    return () => {
      if (stopped) return;
      stopped = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      void flush(true);
    };
  }, [bookId, active]);
}
