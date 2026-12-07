"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Loader2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { importFile } from "@/lib/import";
import { saveBook } from "@/lib/library";
import { cn, formatBytes } from "@/lib/utils";

type QueueItem = { id: string; name: string; size: number; state: "waiting" | "working" | "done" | "error"; message?: string };

export function ImportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [busy, setBusy] = useState(false);

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (!list.length) return;
      setBusy(true);
      const items: QueueItem[] = list.map((f, i) => ({
        id: `${Date.now()}-${i}`,
        name: f.name,
        size: f.size,
        state: "waiting",
      }));
      setQueue(items);

      let imported = 0;
      for (let i = 0; i < list.length; i++) {
        setQueue((prev) =>
          prev.map((q, idx) => (idx === i ? { ...q, state: "working" } : q)),
        );
        try {
          const book = await importFile(list[i]);
          await saveBook(book);
          imported += 1;
          setQueue((prev) =>
            prev.map((q, idx) => (idx === i ? { ...q, state: "done" } : q)),
          );
        } catch (error) {
          setQueue((prev) =>
            prev.map((q, idx) =>
              idx === i
                ? {
                    ...q,
                    state: "error",
                    message: error instanceof Error ? error.message : "Okunamadı",
                  }
                : q,
            ),
          );
        }
      }

      setBusy(false);
      if (imported > 0) {
        toast.success(`${imported} kitap kütüphaneye eklendi`, {
          description: "Rafına göz atabilirsin.",
        });
        router.refresh();
        setTimeout(() => {
          setQueue([]);
          onOpenChange(false);
        }, 900);
      }
    },
    [onOpenChange, router],
  );

  return (
    <Dialog open={open} onOpenChange={(v) => (!busy ? onOpenChange(v) : null)}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-accent" /> Kitaplığına ekle
          </DialogTitle>
          <DialogDescription>
            EPUB, PDF, TXT ve Markdown dosyalarını sürükle. Her şey cihazında kalır,
            hiçbir sunucuya yüklenmez.
          </DialogDescription>
        </DialogHeader>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "group relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border bg-secondary/40 px-6 py-10 text-center transition",
            dragging && "border-primary bg-primary/10",
          )}
        >
          <div className="relative">
            <span className="animate-pulse-ring absolute inset-0 rounded-full bg-primary/20" />
            <div className="relative grid size-14 place-items-center rounded-full bg-card shadow-soft">
              <FileUp className="size-6 text-primary" />
            </div>
          </div>
          <div>
            <p className="text-sm font-medium">Dosyaları buraya bırak</p>
            <p className="mt-1 text-xs text-muted-foreground">
              veya cihazından seçmek için dokun · EPUB · PDF · TXT · MD
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".epub,.pdf,.txt,.md,application/epub+zip,application/pdf,text/plain"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) void handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        {queue.length > 0 && (
          <ul className="max-h-52 space-y-2 overflow-y-auto thin-scrollbar">
            {queue.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-border/70 bg-card px-3 py-2"
              >
                <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary">
                  {item.state === "working" ? (
                    <Loader2 className="size-4 animate-spin text-primary" />
                  ) : item.state === "error" ? (
                    <X className="size-4 text-destructive" />
                  ) : (
                    <FileUp className="size-4 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{item.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.message ?? formatBytes(item.size)}
                  </p>
                </div>
                {item.state === "done" && (
                  <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    Eklendi
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="flex justify-end">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            Kapat
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
