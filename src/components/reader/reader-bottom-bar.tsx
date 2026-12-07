"use client";

import type { CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import type { ReaderPalette } from "@/lib/reader-theme";

type Props = {
  percent: number;
  onSeek: (percent: number) => void;
  onPrev: () => void;
  onNext: () => void;
  page?: number;
  totalPages?: number;
  zoom?: number;
  onZoom?: (zoom: number) => void;
  palette: ReaderPalette;
  dark: boolean;
};

export function ReaderBottomBar({
  percent,
  onSeek,
  onPrev,
  onNext,
  page,
  totalPages,
  zoom,
  onZoom,
  palette,
  dark,
}: Props) {
  const iconButton =
    "text-current hover:bg-transparent hover:opacity-60 focus-visible:ring-current/40";
  const sliderVars = {
    "--secondary": dark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.12)",
    "--primary": palette.accent,
  } as CSSProperties;

  return (
    <footer
      className="relative z-30 flex shrink-0 items-center gap-2 border-t px-2 py-2 backdrop-blur-xl sm:gap-3 sm:px-5"
      style={{
        color: palette.fg,
        borderColor: palette.border,
        background: dark ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.55)",
      }}
    >
      <Button variant="ghost" size="icon-sm" onClick={onPrev} aria-label="Önceki sayfa" className={iconButton}>
        <ChevronLeft className="size-4" />
      </Button>

      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="hidden text-[10px] tabular-nums opacity-60 sm:inline">
          %{Math.round(percent * 100)}
        </span>
        <Slider
          value={[Math.round(percent * 1000)]}
          min={0}
          max={1000}
          step={1}
          onValueChange={([v]) => onSeek(v / 1000)}
          aria-label="Okuma ilerlemesi"
          style={sliderVars}
        />
        {page && totalPages ? (
          <span className="shrink-0 text-[11px] tabular-nums opacity-70">
            {page} / {totalPages}
          </span>
        ) : null}
      </div>

      {zoom !== undefined && onZoom && (
        <div className="hidden items-center gap-1 sm:flex">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onZoom(Math.max(0.6, Number((zoom - 0.15).toFixed(2))))}
            aria-label="Uzaklaştır"
            className={iconButton}
          >
            <Minus className="size-3.5" />
          </Button>
          <span className="w-9 text-center text-[10px] tabular-nums opacity-60">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onZoom(Math.min(2.6, Number((zoom + 0.15).toFixed(2))))}
            aria-label="Yakınlaştır"
            className={iconButton}
          >
            <Plus className="size-3.5" />
          </Button>
        </div>
      )}

      <Button variant="ghost" size="icon-sm" onClick={onNext} aria-label="Sonraki sayfa" className={iconButton}>
        <ChevronRight className="size-4" />
      </Button>
    </footer>
  );
}
