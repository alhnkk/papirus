"use client";

import {
  AlignCenter,
  AlignJustify,
  Bookmark,
  BookmarkPlus,
  ListTree,
  Minus,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { READER_THEMES, type ReaderPalette } from "@/lib/reader-theme";
import type { AppSettings, Bookmark as BookmarkType, Highlight } from "@/lib/types";
import { resolveHighlightColor } from "@/lib/types";
import type { TocItem } from "./epub-reader";

export type PanelTab = "toc" | "notes" | "settings";

type Props = {
  open: boolean;
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  onClose: () => void;
  toc: TocItem[];
  onTocSelect: (href: string) => void;
  highlights: Highlight[];
  bookmarks: BookmarkType[];
  onHighlightDelete: (id: string) => void;
  onBookmarkDelete: (id: string) => void;
  onBookmarkAdd: () => void;
  settings: AppSettings;
  update: (patch: Partial<AppSettings>) => void;
  palette: ReaderPalette;
  onJumpPercent: (percent: number) => void;
  supportsToc: boolean;
  isPdf?: boolean;
  zoom?: number;
  onZoom?: (zoom: number) => void;
};

const TABS: { id: PanelTab; label: string; icon: typeof ListTree }[] = [
  { id: "toc", label: "İçindekiler", icon: ListTree },
  { id: "notes", label: "Notlar", icon: Bookmark },
  { id: "settings", label: "Görünüm", icon: SlidersHorizontal },
];

export function ReaderPanel(props: Props) {
  const { open, tab, onTab, onClose, palette } = props;

  return (
    <>
      <div
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <aside
        className={cn(
          "fixed z-50 flex flex-col border-border bg-card shadow-2xl transition-transform duration-300 ease-out",
          "inset-x-0 bottom-0 max-h-[82dvh] rounded-t-3xl border-t",
          "sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[360px] sm:rounded-none sm:border-l sm:border-t-0",
          open
            ? "translate-y-0 sm:translate-x-0"
            : "translate-y-full sm:translate-x-full sm:translate-y-0",
        )}
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
          <div className="flex gap-1 rounded-full bg-secondary p-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => onTab(t.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition",
                  tab === t.id
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <t.icon className="size-3.5" />
                {t.label}
              </button>
            ))}
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Paneli kapat">
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto thin-scrollbar p-4">
          {tab === "toc" && (
            <div>
              {!props.supportsToc || props.toc.length === 0 ? (
                <p className="rounded-xl bg-secondary/60 p-4 text-[13px] text-muted-foreground">
                  Bu dosyada içindekiler tablosu bulunamadı. İlerleme çubuğundan
                  istediğin yere atlayabilirsin.
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {props.toc.map((item, i) => (
                    <li key={`${item.href}-${i}`}>
                      <button
                        onClick={() => props.onTocSelect(item.href)}
                        className="w-full rounded-lg px-2.5 py-2 text-left text-[13px] leading-snug text-foreground/85 transition hover:bg-secondary"
                        style={{ paddingLeft: `${10 + item.depth * 12}px` }}
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === "notes" && (
            <div className="space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Alıntılar · {props.highlights.length}
                  </h3>
                </div>
                {props.highlights.length === 0 ? (
                  <p className="rounded-xl bg-secondary/60 p-3 text-[12px] text-muted-foreground">
                    Metni seçip renk seçerek alıntı ekleyebilirsin.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {props.highlights.map((h) => (
                      <li
                        key={h.id}
                        className="group rounded-xl border border-border/70 bg-background/60 p-3"
                      >
                        <div className="flex items-start gap-2">
                          <span
                            className="mt-1 size-2.5 shrink-0 rounded-full"
                            style={{ background: resolveHighlightColor(h.color) }}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-4 text-[13px] leading-relaxed">
                              “{h.text}”
                            </p>
                            {h.note && (
                              <p className="mt-1.5 rounded-lg bg-secondary/70 px-2 py-1 text-[11px] text-muted-foreground">
                                {h.note}
                              </p>
                            )}
                            <p className="mt-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                              {h.chapter ? `${h.chapter} · ` : ""}
                              %{Math.round(h.percent * 100)}
                            </p>
                          </div>
                          <button
                            onClick={() => props.onHighlightDelete(h.id)}
                            className="rounded-md p-1 text-muted-foreground opacity-0 transition hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                            aria-label="Alıntıyı sil"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Yer imleri · {props.bookmarks.length}
                  </h3>
                  <Button variant="ghost" size="sm" onClick={props.onBookmarkAdd}>
                    <BookmarkPlus className="size-3.5" /> Ekle
                  </Button>
                </div>
                {props.bookmarks.length === 0 ? (
                  <p className="rounded-xl bg-secondary/60 p-3 text-[12px] text-muted-foreground">
                    Kaldığın yeri işaretlemek için yer imi ekle.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {props.bookmarks.map((b) => (
                      <li
                        key={b.id}
                        className="group flex items-center gap-2 rounded-xl border border-border/70 px-3 py-2"
                      >
                        <button
                          className="min-w-0 flex-1 text-left"
                          onClick={() => props.onJumpPercent(b.percent)}
                        >
                          <p className="truncate text-[13px]">{b.label}</p>
                          <p className="text-[10px] text-muted-foreground">
                            %{Math.round(b.percent * 100)}
                          </p>
                        </button>
                        <button
                          onClick={() => props.onBookmarkDelete(b.id)}
                          className="rounded-md p-1 text-muted-foreground opacity-0 transition hover:text-destructive group-hover:opacity-100"
                          aria-label="Yer imini sil"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {tab === "settings" && (
            <div className="space-y-6">
              <section>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Tema
                </h3>
                <div className="grid grid-cols-4 gap-2">
                  {READER_THEMES.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => props.update({ readerTheme: t.id })}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-xl border p-2 transition",
                        props.settings.readerTheme === t.id
                          ? "border-primary ring-2 ring-primary/25"
                          : "border-border hover:border-foreground/25",
                      )}
                    >
                      <span
                        className="grid h-9 w-full place-items-center rounded-lg font-serif text-sm"
                        style={{ background: t.bg, color: t.fg }}
                      >
                        Aa
                      </span>
                      <span className="text-[10px] text-muted-foreground">{t.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              {props.isPdf && (
                <section>
                  <div className="mb-2 flex items-center justify-between text-[12px]">
                    <span className="text-muted-foreground">Sayfa yakınlaştırma</span>
                    <span className="font-medium tabular-nums">
                      {Math.round((props.zoom ?? 1) * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() =>
                        props.onZoom?.(Math.max(0.6, Number(((props.zoom ?? 1) - 0.15).toFixed(2))))
                      }
                      aria-label="Uzaklaştır"
                    >
                      <Minus className="size-3.5" />
                    </Button>
                    <Slider
                      value={[Math.round((props.zoom ?? 1) * 100)]}
                      min={60}
                      max={260}
                      step={5}
                      onValueChange={([v]) => props.onZoom?.(v / 100)}
                    />
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() =>
                        props.onZoom?.(Math.min(2.6, Number(((props.zoom ?? 1) + 0.15).toFixed(2))))
                      }
                      aria-label="Yakınlaştır"
                    >
                      <Plus className="size-3.5" />
                    </Button>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                    PDF sayfaları görüntü olarak çizilir; yazı tipi ve satır aralığı
                    değiştirilemez. Boyut için yakınlaştırmayı kullan.
                  </p>
                </section>
              )}

              {!props.isPdf && (
              <>
              <section>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Yazı tipi
                </h3>                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-secondary p-1">
                  {(["serif", "sans", "mono"] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => props.update({ fontFamily: f })}
                      className={cn(
                        "rounded-lg py-1.5 text-[12px] font-medium capitalize transition",
                        props.settings.fontFamily === f
                          ? "bg-card shadow-sm"
                          : "text-muted-foreground",
                      )}
                    >
                      {f === "serif" ? "Serif" : f === "sans" ? "Sans" : "Mono"}
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between text-[12px]">
                    <span className="text-muted-foreground">Yazı boyutu</span>
                    <span className="font-medium tabular-nums">{props.settings.fontSize}px</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() => props.update({ fontSize: Math.max(14, props.settings.fontSize - 1) })}
                      aria-label="Küçült"
                    >
                      <Minus className="size-3.5" />
                    </Button>
                    <Slider
                      value={[props.settings.fontSize]}
                      min={14}
                      max={30}
                      step={1}
                      onValueChange={([v]) => props.update({ fontSize: v })}
                    />
                    <Button
                      variant="outline"
                      size="icon-sm"
                      onClick={() => props.update({ fontSize: Math.min(30, props.settings.fontSize + 1) })}
                      aria-label="Büyüt"
                    >
                      <Plus className="size-3.5" />
                    </Button>
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-[12px]">
                    <span className="text-muted-foreground">Satır aralığı</span>
                    <span className="font-medium tabular-nums">{props.settings.lineHeight.toFixed(2)}</span>
                  </div>
                  <Slider
                    value={[props.settings.lineHeight]}
                    min={1.3}
                    max={2.2}
                    step={0.05}
                    onValueChange={([v]) => props.update({ lineHeight: v })}
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-[12px]">
                    <span className="text-muted-foreground">Kenar boşluğu</span>
                    <span className="font-medium tabular-nums">{props.settings.margin}%</span>
                  </div>
                  <Slider
                    value={[props.settings.margin]}
                    min={2}
                    max={18}
                    step={1}
                    onValueChange={([v]) => props.update({ margin: v })}
                  />
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Hizalama
                </h3>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-secondary p-1">
                  {([
                    { id: "left", label: "Sola", icon: AlignCenter },
                    { id: "justify", label: "İki yana", icon: AlignJustify },
                  ] as const).map((a) => (
                    <button
                      key={a.id}
                      onClick={() => props.update({ textAlign: a.id })}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[12px] font-medium transition",
                        props.settings.textAlign === a.id
                          ? "bg-card shadow-sm"
                          : "text-muted-foreground",
                      )}
                    >
                      <a.icon className="size-3.5" /> {a.label}
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Okuma akışı
                </h3>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-secondary p-1">
                  {([
                    { id: "paginated", label: "Sayfa çevir" },
                    { id: "scrolled", label: "Kaydır" },
                  ] as const).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => props.update({ flow: f.id })}
                      className={cn(
                        "rounded-lg py-1.5 text-[12px] font-medium transition",
                        props.settings.flow === f.id
                          ? "bg-card shadow-sm"
                          : "text-muted-foreground",
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </section>
              </>
              )}

              <section className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2.5">
                <div>
                  <p className="text-[13px] font-medium">Ekranı açık tut</p>
                  <p className="text-[11px] text-muted-foreground">Okurken uykuya geçmesin</p>
                </div>
                <Switch
                  checked={props.settings.keepAwake}
                  onCheckedChange={(v) => props.update({ keepAwake: v })}
                />
              </section>

              <p className="text-center text-[10px] text-muted-foreground">
                Ayarlar yalnızca bu cihazda saklanır
              </p>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
