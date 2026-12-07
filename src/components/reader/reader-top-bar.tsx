"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BookmarkPlus,
  Headphones,
  ListTree,
  NotebookPen,
  PanelTopClose,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ReaderPalette } from "@/lib/reader-theme";
import type { PanelTab } from "./reader-panel";

type Props = {
  title: string;
  author: string;
  chapter?: string;
  percent: number;
  palette: ReaderPalette;
  onPanel: (tab: PanelTab) => void;
  onBookmark: () => void;
  onTts: () => void;
  ttsActive: boolean;
  dark: boolean;
  onHideChrome: () => void;
};

export function ReaderTopBar({
  title,
  author,
  chapter,
  percent,
  palette,
  onPanel,
  onBookmark,
  onTts,
  ttsActive,
  dark,
  onHideChrome,
}: Props) {
  const iconButton =
    "text-current hover:bg-transparent hover:opacity-60 focus-visible:ring-current/40";

  return (
    <header
      className="relative z-30 flex h-14 shrink-0 items-center gap-2 border-b px-1.5 backdrop-blur-xl sm:px-4"
      style={{
        color: palette.fg,
        borderColor: palette.border,
        background: dark ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.55)",
      }}
    >
      <Button variant="ghost" size="icon-sm" asChild aria-label="Kütüphaneye dön" className={iconButton}>
        <Link href="/">
          <ArrowLeft className="size-4" />
        </Link>
      </Button>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold leading-tight">{title}</p>
        <p className="truncate text-[10px] uppercase tracking-wider opacity-60">
          {chapter || author}
        </p>
      </div>

      <span
        className="hidden rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums sm:inline"
        style={{ background: dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)" }}
      >
        %{Math.round(percent * 100)}
      </span>

      <div className="flex items-center gap-0.5">
        <Button variant="ghost" size="icon-sm" onClick={() => onPanel("toc")} aria-label="İçindekiler" className={iconButton}>
          <ListTree className="size-4" />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={() => onPanel("notes")} aria-label="Notlar" className={iconButton}>
          <NotebookPen className="size-4" />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onBookmark} aria-label="Yer imi ekle" className={iconButton}>
          <BookmarkPlus className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onTts}
          aria-label="Sesli oku"
          className={cn(iconButton, ttsActive && "text-primary opacity-100")}
        >
          <Headphones className="size-4" />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={() => onPanel("settings")} aria-label="Görünüm" className={iconButton}>
          <SlidersHorizontal className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onHideChrome}
          aria-label="Araç çubuklarını gizle"
          title="Araç çubuklarını gizle (H)"
          className={iconButton}
        >
          <PanelTopClose className="size-4" />
        </Button>
      </div>
    </header>
  );
}
