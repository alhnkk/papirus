"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Highlighter, PanelTopOpen, X } from "lucide-react";
import { toast } from "sonner";
import { EpubReader, type EpubHandle, type TocItem } from "@/components/reader/epub-reader";
import { PdfReader, type PdfHandle, type PdfOutlineItem } from "@/components/reader/pdf-reader";
import { TxtReader, type TxtHandle } from "@/components/reader/txt-reader";
import { ReaderPanel, type PanelTab } from "@/components/reader/reader-panel";
import { ReaderTopBar } from "@/components/reader/reader-top-bar";
import { ReaderBottomBar } from "@/components/reader/reader-bottom-bar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { useBook, useBookmarks, useHighlights, addBookmark, addHighlight, patchBook, removeBookmark, removeHighlight } from "@/lib/library";
import { useSettings } from "@/lib/settings";
import { getReaderTheme } from "@/lib/reader-theme";
import { useReadingTimer } from "@/hooks/use-reading-timer";
import { HIGHLIGHT_COLORS } from "@/lib/types";
import { attachTapSwipe, isInteractiveTarget } from "@/lib/gesture";
import { cn, uid } from "@/lib/utils";

type Selection = { cfi?: string; text: string };

export default function ReaderPage() {
  return (
    <Suspense fallback={null}>
      <ReaderView />
    </Suspense>
  );
}

function ReaderView() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";
  const book = useBook(id);
  const highlights = useHighlights(id);
  const bookmarks = useBookmarks(id);
  const { settings, update } = useSettings();
  const palette = getReaderTheme(settings.readerTheme);
  const dark = settings.readerTheme === "night" || settings.readerTheme === "midnight";

  const [panel, setPanel] = useState<PanelTab | null>(null);
  const [toc, setToc] = useState<TocItem[]>([]);
  const [outline, setOutline] = useState<PdfOutlineItem[]>([]);
  const [percent, setPercent] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [tts, setTts] = useState(false);
  const [missing, setMissing] = useState(false);
  const [chapter, setChapter] = useState<string | undefined>();
  const [chrome, setChrome] = useState(true);

  const contentRef = useRef<HTMLDivElement>(null);
  const openedRef = useRef<string | null>(null);

  const epubRef = useRef<EpubHandle>(null);
  const pdfRef = useRef<PdfHandle>(null);
  const txtRef = useRef<TxtHandle>(null);
  const saveTimer = useRef<number | null>(null);
  const latest = useRef({ percent: 0, page: 1, location: null as string | null });

  useReadingTimer(id, Boolean(book));

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (book === undefined) {
      const t = window.setTimeout(() => setMissing(true), 2500);
      return () => window.clearTimeout(t);
    }
    setMissing(false);
    if (openedRef.current === book.id) return;
    openedRef.current = book.id;
    setPage(book.page || 1);
    setPercent(book.progress || 0);
    void patchBook(book.id, { lastOpenedAt: Date.now() });
  }, [book]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const persist = useCallback(
    (next: { percent?: number; page?: number; location?: string | null }) => {
      if (next.percent !== undefined) latest.current.percent = next.percent;
      if (next.page !== undefined) latest.current.page = next.page;
      if (next.location !== undefined) latest.current.location = next.location;
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(() => {
        const p = Math.min(1, Math.max(0, latest.current.percent));
        void patchBook(id, {
          progress: p,
          page: latest.current.page,
          location: latest.current.location,
          lastOpenedAt: Date.now(),
          status: p >= 0.995 ? "finished" : p > 0.001 ? "reading" : "unread",
        });
      }, 700);
    },
    [id],
  );

  useEffect(() => {
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, []);

  const handleEpubProgress = useCallback(
    (p: number, cfi: string, chapter?: string) => {
      setPercent(p);
      setChapter(chapter);
      persist({ percent: p, location: cfi });
    },
    [persist],
  );

  const handlePdfPage = useCallback(
    (p: number, total: number) => {
      setPage(p);
      setTotalPages(total);
      const pct = total > 0 ? p / total : 0;
      setPercent(pct);
      persist({ percent: pct, page: p });
    },
    [persist],
  );

  const handleTxtProgress = useCallback(
    (p: number) => {
      setPercent(p);
      persist({ percent: p });
    },
    [persist],
  );

  const seek = useCallback(
    (p: number) => {
      const clamped = Math.min(1, Math.max(0, p));
      setPercent(clamped);
      if (book?.format === "epub") epubRef.current?.seek(clamped);
      if (book?.format === "txt") txtRef.current?.seek(clamped);
      if (book?.format === "pdf" && totalPages) {
        const target = Math.max(1, Math.round(clamped * totalPages));
        pdfRef.current?.goToPage(target);
      }
      persist({ percent: clamped });
    },
    [book?.format, persist, totalPages],
  );

  const next = useCallback(() => {
    if (book?.format === "epub") epubRef.current?.next();
    else if (book?.format === "pdf") pdfRef.current?.next();
    else txtRef.current?.next();
  }, [book?.format]);

  const prev = useCallback(() => {
    if (book?.format === "epub") epubRef.current?.prev();
    else if (book?.format === "pdf") pdfRef.current?.prev();
    else txtRef.current?.prev();
  }, [book?.format]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        prev();
      } else if (e.key === "Escape") {
        setPanel(null);
        setSelection(null);
      } else if (e.key === "h" || e.key === "H") {
        setChrome((visible) => !visible);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  const gestureState = useRef({ panel, selection });

  useEffect(() => {
    gestureState.current = { panel, selection };
  }, [panel, selection]);

  useEffect(() => {
    const node = contentRef.current;
    if (!node) return;
    return attachTapSwipe(
      node,
      {
        onTap: () => undefined,
        onSwipe: (direction) => (direction === "next" ? next() : prev()),
      },
      (event) => {
        if (isInteractiveTarget(event)) return true;
        if (gestureState.current.panel !== null) return true;
        if (gestureState.current.selection) {
          setSelection(null);
          return true;
        }
        if (window.getSelection()?.toString()) return true;
        return false;
      },
    );
  }, [next, prev]);

  useEffect(() => {
    if (!settings.keepAwake) return;
    let sentinel: WakeLockSentinel | null = null;
    const request = async () => {
      try {
        sentinel = await navigator.wakeLock?.request("screen");
      } catch {
        /* not supported */
      }
    };
    void request();
    const onVis = () => {
      if (!document.hidden) void request();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      void sentinel?.release().catch(() => undefined);
    };
  }, [settings.keepAwake]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);

  const speak = useCallback(async () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error("Bu tarayıcı sesli okumayı desteklemiyor");
      return;
    }
    if (tts) {
      window.speechSynthesis.cancel();
      setTts(false);
      return;
    }
    let text = "";
    if (book?.format === "epub") text = epubRef.current?.getText() ?? "";
    else if (book?.format === "txt") text = txtRef.current?.getText() ?? "";
    else text = (await pdfRef.current?.getPageText()) ?? "";
    text = text.replace(/\s+/g, " ").trim();
    if (!text) {
      toast.error("Okunacak metin bulunamadı");
      return;
    }
    const chunks = text.match(/[^.!?]+[.!?]?/g) ?? [text];
    const synth = window.speechSynthesis;
    synth.cancel();
    setTts(true);
    let index = 0;
    const speakNext = () => {
      if (index >= chunks.length) {
        setTts(false);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[index].slice(0, 260));
      utterance.lang = "tr-TR";
      utterance.rate = 1;
      utterance.onend = () => {
        index += 1;
        speakNext();
      };
      utterance.onerror = () => setTts(false);
      synth.speak(utterance);
    };
    speakNext();
  }, [book?.format, tts]);

  const saveSelection = useCallback(
    async (color: string, note?: string) => {
      if (!selection || !book) return;
      const highlight = {
        id: uid("hl"),
        bookId: book.id,
        cfi: selection.cfi,
        page: book.format === "pdf" ? page : undefined,
        text: selection.text.slice(0, 1200),
        note,
        color,
        chapter,
        percent,
        createdAt: Date.now(),
      };
      await addHighlight(highlight);
      if (selection.cfi) epubRef.current?.addHighlight(selection.cfi, color);
      setSelection(null);
      setNoteOpen(false);
      setNoteText("");
      toast.success("Alıntı kaydedildi");
    },
    [book, chapter, page, percent, selection],
  );

  const addBookmarkHere = useCallback(async () => {
    if (!book) return;
    await addBookmark({
      id: uid("bm"),
      bookId: book.id,
      cfi: book.format === "epub" ? latest.current.location ?? undefined : undefined,
      page: book.format === "pdf" ? page : undefined,
      label: chapter || (book.format === "pdf" ? `Sayfa ${page}` : `%${Math.round(percent * 100)}`),
      percent,
      createdAt: Date.now(),
    });
    toast.success("Yer imi eklendi");
  }, [book, chapter, page, percent]);

  const jumpTo = useCallback(
    (target: { cfi?: string; page?: number; percent: number }) => {
      if (target.cfi) epubRef.current?.goTo(target.cfi);
      else if (target.page) pdfRef.current?.goToPage(target.page);
      else seek(target.percent);
      setPanel(null);
    },
    [seek],
  );

  const tocItems: TocItem[] = useMemo(() => {
    if (book?.format === "pdf") {
      return outline.map((o) => ({ label: o.label, href: String(o.page), depth: o.depth }));
    }
    return toc;
  }, [book?.format, outline, toc]);

  if (missing && !book) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <p className="font-serif text-2xl">Kitap bulunamadı</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Bu kitap kaldırılmış olabilir.
          </p>
          <Button asChild className="mt-5">
            <Link href="/">
              <ArrowLeft className="size-4" /> Kütüphaneye dön
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="flex flex-col items-center gap-3">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-xs text-muted-foreground">Kitap açılıyor…</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex h-dvh flex-col overflow-hidden"
      style={{ background: palette.bg, color: palette.fg }}
    >
      <div
        className={cn(
          "shrink-0 overflow-hidden transition-[height,opacity] duration-300 ease-out",
          chrome ? "h-14 opacity-100" : "h-0 opacity-0",
        )}
        aria-hidden={!chrome}
      >
        <ReaderTopBar
          title={book.title}
          author={book.author}
          chapter={chapter}
          percent={percent}
          palette={palette}
          onPanel={(tab) => setPanel(tab)}
          onBookmark={() => void addBookmarkHere()}
          onTts={() => void speak()}
          ttsActive={tts}
          dark={dark}
          onHideChrome={() => setChrome(false)}
        />
      </div>

      <div
        ref={contentRef}
        className="relative min-h-0 flex-1"
        style={{ touchAction: "pan-y" }}
      >
        {book.format === "epub" && (
          <EpubReader
            ref={epubRef}
            book={book}
            settings={settings}
            palette={palette}
            highlights={highlights ?? []}
            onProgress={handleEpubProgress}
            onToc={setToc}
            onSelect={(sel) => setSelection(sel ? { cfi: sel.cfi, text: sel.text } : null)}
            onGesture={(gesture) => {
              if (gesture.type === "tap") setChrome((visible) => !visible);
              else if (gesture.direction === "next") next();
              else prev();
            }}
          />
        )}
        {book.format === "pdf" && (
          <PdfReader
            ref={pdfRef}
            book={book}
            page={page}
            zoom={zoom}
            palette={palette}
            highlights={highlights ?? []}
            onPageChange={handlePdfPage}
            onTotal={setTotalPages}
            onOutline={setOutline}
            onSelect={(sel) => setSelection(sel ? { text: sel.text } : null)}
          />
        )}
        {book.format === "txt" && (
          <TxtReader
            ref={txtRef}
            book={book}
            settings={settings}
            palette={palette}
            highlights={highlights ?? []}
            onProgress={handleTxtProgress}
            onSelect={(sel) => setSelection(sel ? { text: sel.text } : null)}
          />
        )}

        {!chrome && (
          <button
            onClick={() => setChrome(true)}
            className="absolute right-3 top-3 z-20 grid size-9 place-items-center rounded-full border shadow-lg backdrop-blur transition hover:scale-105"
            style={{
              background: dark ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.85)",
              borderColor: palette.border,
              color: palette.fg,
            }}
            aria-label="Araç çubuklarını göster"
            title="Araç çubuklarını göster (H)"
          >
            <PanelTopOpen className="size-4" />
          </button>
        )}

        {selection && (
          <div className="absolute inset-x-0 bottom-4 z-20 flex justify-center px-4">
            <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-2xl">
              <span className="hidden items-center gap-1 pl-1 text-[11px] font-medium text-muted-foreground sm:flex">
                <Highlighter className="size-3.5" /> İşaretle
              </span>
              {HIGHLIGHT_COLORS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => void saveSelection(c.value)}
                  className="size-7 rounded-full border-2 border-white/60 shadow transition hover:scale-110"
                  style={{ background: c.value }}
                  aria-label={`${c.label} rengiyle işaretle`}
                />
              ))}
              <button
                onClick={() => setNoteOpen(true)}
                className="rounded-lg px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/10"
              >
                Not ekle
              </button>
              <button
                onClick={() => setSelection(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-secondary"
                aria-label="Seçimi kapat"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div
        className={cn(
          "shrink-0 overflow-hidden transition-[max-height,opacity] duration-300 ease-out",
          chrome ? "max-h-28 opacity-100" : "max-h-0 opacity-0",
        )}
        aria-hidden={!chrome}
      >
        <ReaderBottomBar
          percent={percent}
          onSeek={seek}
          onPrev={prev}
          onNext={next}
          page={book.format === "pdf" ? page : undefined}
          totalPages={book.format === "pdf" ? totalPages : undefined}
          zoom={book.format === "pdf" ? zoom : undefined}
          onZoom={book.format === "pdf" ? setZoom : undefined}
          palette={palette}
          dark={dark}
        />
      </div>

      <ReaderPanel
        open={panel !== null}
        tab={panel ?? "toc"}
        onTab={(tab) => setPanel(tab)}
        onClose={() => setPanel(null)}
        toc={tocItems}
        onTocSelect={(href) => {
          if (book.format === "pdf") pdfRef.current?.goToPage(Number(href));
          else epubRef.current?.goTo(href);
          setPanel(null);
        }}
        highlights={highlights ?? []}
        bookmarks={bookmarks ?? []}
        onHighlightDelete={(hid) => void removeHighlight(hid)}
        onBookmarkDelete={(bid) => void removeBookmark(bid)}
        onBookmarkAdd={() => void addBookmarkHere()}
        settings={settings}
        update={update}
        palette={palette}
        onJumpPercent={(p) => seek(p)}
        supportsToc={book.format !== "txt"}
        isPdf={book.format === "pdf"}
        zoom={zoom}
        onZoom={setZoom}
      />

      <Dialog open={noteOpen} onOpenChange={setNoteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Alıntıya not ekle</DialogTitle>
          </DialogHeader>
          <p
            className={cn(
              "max-h-28 overflow-y-auto rounded-xl bg-secondary/70 p-3 text-[13px] italic leading-relaxed",
            )}
          >
            “{selection?.text.slice(0, 400)}”
          </p>
          <Textarea
            autoFocus
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Aklında ne kaldı?"
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setNoteOpen(false)}>
              Vazgeç
            </Button>
            <Button onClick={() => void saveSelection(HIGHLIGHT_COLORS[0].value, noteText.trim() || undefined)}>
              Kaydet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
