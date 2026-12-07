"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Library,
  Plus,
  Quote,
  Settings2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSettings } from "@/lib/settings";
import { useReadingStats } from "@/lib/stats";
import { ImportDialog } from "./import-dialog";
import { SyncStatus } from "./sync-status";
import { AccountMenu } from "./account-menu";
import { IMPORT_EVENT } from "@/lib/events";
import { Button } from "./ui/button";

const NAV = [
  { href: "/", label: "Kütüphane", icon: Library },
  { href: "/stats", label: "İstatistik", icon: BarChart3 },
  { href: "/feed", label: "Akış", icon: Quote },
  { href: "/settings", label: "Ayarlar", icon: Settings2 },
];

function GoalRing({ percent, size = 44 }: { percent: number; size?: number }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={4} className="stroke-secondary" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={4}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c - (Math.min(100, percent) / 100) * c}
        className="stroke-primary transition-[stroke-dashoffset] duration-700"
      />
    </svg>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [importOpen, setImportOpen] = useState(false);
  const { settings } = useSettings();
  const stats = useReadingStats();

  useEffect(() => {
    const open = () => setImportOpen(true);
    window.addEventListener(IMPORT_EVENT, open);
    return () => window.removeEventListener(IMPORT_EVENT, open);
  }, []);

  if (pathname.startsWith("/reader")) return <>{children}</>;

  const goalSeconds = settings.dailyGoalMinutes * 60;
  const goalPercent = goalSeconds ? (stats.today / goalSeconds) * 100 : 0;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border/70 bg-card/40 px-4 py-6 lg:flex">
        <Link href="/" className="flex items-center gap-3 px-2">
          <span className="relative grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-primary to-emerald-700 text-primary-foreground shadow-soft">
            <BookOpen className="size-5" />
          </span>
          <span>
            <span className="block font-serif text-lg font-semibold leading-none tracking-tight">
              Papirus
            </span>
            <span className="mt-1 block text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              okuma kütüphanesi
            </span>
          </span>
        </Link>

        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
                )}
              >
                <item.icon className={cn("size-4", active && "text-primary")} />
                {item.label}
                {active && (
                  <span className="absolute right-3 size-1.5 rounded-full bg-primary" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <AccountMenu />
          <SyncStatus />
          <div className="rounded-2xl border border-border/70 bg-card p-3.5 shadow-soft">
            <div className="flex items-center gap-3">
              <div className="relative grid place-items-center">
                <GoalRing percent={goalPercent} />
                <span className="absolute text-[10px] font-semibold">
                  {Math.round(Math.min(100, goalPercent))}%
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-medium">Günlük hedef</p>
                <p className="text-[11px] text-muted-foreground">
                  {Math.round(stats.today / 60)} / {settings.dailyGoalMinutes} dk
                  {stats.streak > 0 ? ` · ${stats.streak} gün seri` : ""}
                </p>
              </div>
            </div>
          </div>
          <Button className="w-full" onClick={() => setImportOpen(true)}>
            <Plus className="size-4" /> Kitap ekle
          </Button>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="glass sticky top-0 z-30 flex items-center justify-between border-b border-border/60 px-4 py-3 lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-primary to-emerald-700 text-primary-foreground">
              <BookOpen className="size-4" />
            </span>
            <span className="font-serif text-base font-semibold">Papirus</span>
          </Link>
          <div className="flex items-center gap-2">
            <AccountMenu className="w-auto" />
            <Button size="sm" onClick={() => setImportOpen(true)}>
              <Plus className="size-4" /> Ekle
            </Button>
          </div>
        </header>

        <main className="flex-1 pb-24 lg:pb-0">{children}</main>

        <nav className="glass safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border/60 px-2 pt-1.5 lg:hidden">
          <ul className="mx-auto flex max-w-md items-center justify-between">
            {NAV.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href} className="flex-1">
                  <Link
                    href={item.href}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-9 place-items-center rounded-xl transition",
                        active && "bg-primary/12",
                      )}
                    >
                      <item.icon className="size-[18px]" />
                    </span>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <ImportDialog open={importOpen} onOpenChange={setImportOpen} />
    </div>
  );
}
