"use client";

import Link from "next/link";
import { Cloud, CloudOff, Loader2, RefreshCw } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useSyncEngine } from "@/lib/sync";
import { cn } from "@/lib/utils";

function timeAgo(at: number | null) {
  if (!at) return "henüz eşitlenmedi";
  const diff = Math.max(0, Date.now() - at);
  const min = Math.floor(diff / 60000);
  if (min < 1) return "az önce";
  if (min < 60) return `${min} dk önce`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour} sa önce`;
  return `${Math.floor(hour / 24)} gün önce`;
}

export function SyncStatus({ className }: { className?: string }) {
  const { user, configured } = useAuth();
  const { phase, lastSyncAt, error, sync } = useSyncEngine(user?.id ?? null);

  if (!configured) {
    return (
      <div
        className={cn(
          "flex items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2 text-[11px] text-muted-foreground",
          className,
        )}
      >
        <CloudOff className="size-3.5 shrink-0" />
        Eşitleme kapalı
      </div>
    );
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className={cn(
          "flex items-center gap-2 rounded-xl border border-border/70 bg-card px-3 py-2 text-[11px] font-medium text-muted-foreground transition hover:border-primary/40 hover:text-primary",
          className,
        )}
      >
        <Cloud className="size-3.5 shrink-0" />
        Cihazlar arası eşitle
      </Link>
    );
  }

  const syncing = phase === "syncing";

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl border border-border/70 bg-card px-3 py-2 text-[11px]",
        className,
      )}
      title={error ?? undefined}
    >
      {syncing ? (
        <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />
      ) : phase === "error" ? (
        <CloudOff className="size-3.5 shrink-0 text-destructive" />
      ) : (
        <Cloud className="size-3.5 shrink-0 text-primary" />
      )}
      <span className="min-w-0 flex-1 truncate">
        {syncing
          ? "Eşitleniyor..."
          : phase === "error"
            ? "Eşitleme hatası"
            : `Eşitlendi · ${timeAgo(lastSyncAt)}`}
      </span>
      <button
        type="button"
        onClick={() => void sync()}
        disabled={syncing}
        aria-label="Şimdi eşitle"
        className="shrink-0 rounded-md p-1 text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-40"
      >
        <RefreshCw className="size-3.5" />
      </button>
    </div>
  );
}
