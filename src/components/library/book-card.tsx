"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BookOpen,
  Check,
  FolderPlus,
  Heart,
  MoreHorizontal,
  PencilLine,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { BookCover } from "./book-cover";
import { RenameBookDialog } from "./rename-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { deleteBookDeep } from "@/lib/db";
import {
  patchBook,
  setBookStatus,
  toggleBookCollection,
  toggleFavorite,
} from "@/lib/library";
import type { Book, Collection } from "@/lib/types";
import { cn } from "@/lib/utils";

export function BookCard({
  book,
  collections,
  view = "grid",
}: {
  book: Book;
  collections: Collection[];
  view?: "grid" | "list";
}) {
  const [confirm, setConfirm] = useState(false);
  const [rename, setRename] = useState(false);
  const percent = Math.round(book.progress * 100);

  const remove = async () => {
    await deleteBookDeep(book.id);
    setConfirm(false);
    toast.success("Kitap kütüphaneden kaldırıldı");
  };

  if (view === "list") {
    return (
      <>
      <div className="group flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-3 transition hover:border-primary/30 hover:shadow-soft">
        <Link href={`/reader?id=${book.id}`} className="w-12 shrink-0">
          <BookCover book={book} compact />
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/reader?id=${book.id}`} className="block">
            <p className="truncate text-sm font-semibold">{book.title}</p>
            <p className="truncate text-xs text-muted-foreground">{book.author}</p>
          </Link>
          <div className="mt-2 flex items-center gap-2">
            <div className="h-1 w-full max-w-40 overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
            </div>
            <span className="text-[11px] tabular-nums text-muted-foreground">{percent}%</span>
          </div>
        </div>
        <Badge variant="outline" className="hidden sm:inline-flex">
          {book.format.toUpperCase()}
        </Badge>
        <Button variant="ghost" size="icon-sm" asChild>
          <Link href={`/reader?id=${book.id}`} aria-label="Oku">
            <BookOpen className="size-4" />
          </Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Kitap seçenekleri">
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>{book.title.slice(0, 22)}</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => setRename(true)}>
              <PencilLine /> Yeniden adlandır
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void toggleFavorite(book)}>
              <Heart className={cn("size-4", book.favorite && "fill-rose-500 text-rose-500")} />
              {book.favorite ? "Favoriden çıkar" : "Favorilere ekle"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:bg-destructive/10"
              onClick={() => setConfirm(true)}
            >
              <Trash2 /> Kütüphaneden kaldır
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <RenameBookDialog key={`${book.id}-${book.title}`} book={book} open={rename} onOpenChange={setRename} />
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Kitabı kaldır?</DialogTitle>
            <DialogDescription>
              &quot;{book.title}&quot; ve bu kitaba ait notlar, alıntılar ve okuma geçmişi
              cihazından silinecek. Bu işlem geri alınamaz.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Vazgeç
            </Button>
            <Button variant="destructive" onClick={() => void remove()}>
              <Trash2 className="size-4" /> Kaldır
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

  return (
    <>
      <div className="group relative">
        <Link href={`/reader?id=${book.id}`} className="block">
          <div className="relative overflow-hidden rounded-xl transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_24px_50px_-24px_rgba(0,0,0,0.6)]">
            <BookCover book={book} />
            <div className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-black/80 to-transparent p-3 pt-8 transition-transform duration-300 group-hover:translate-y-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-stone-900">
                <BookOpen className="size-3" /> {percent > 0 ? "Devam et" : "Oku"}
              </span>
            </div>
            {book.favorite && (
              <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-black/40 backdrop-blur">
                <Heart className="size-3 fill-rose-400 text-rose-400" />
              </span>
            )}
          </div>
        </Link>

        <div className="mt-2.5 px-0.5">
          <div className="flex items-start justify-between gap-1">
            <Link href={`/reader?id=${book.id}`} className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold leading-snug">{book.title}</p>
              <p className="truncate text-[11px] text-muted-foreground">{book.author}</p>
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="-mr-1.5 -mt-0.5 shrink-0 opacity-60 group-hover:opacity-100"
                  aria-label="Kitap seçenekleri"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>{book.title.slice(0, 22)}</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => setRename(true)}>
                  <PencilLine /> Yeniden adlandır
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void toggleFavorite(book)}>
                  <Heart className={cn("size-4", book.favorite && "fill-rose-500 text-rose-500")} />
                  {book.favorite ? "Favoriden çıkar" : "Favorilere ekle"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void setBookStatus(book.id, "finished")}>
                  <Check /> Bitirdim olarak işaretle
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void patchBook(book.id, { progress: 0, location: null, page: 1, status: "unread" })}>
                  <BookOpen /> Baştan başlat
                </DropdownMenuItem>
                {collections.length > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Koleksiyon</DropdownMenuLabel>
                    {collections.map((c) => (
                      <DropdownMenuItem
                        key={c.id}
                        onClick={() => void toggleBookCollection(book.id, c.id)}
                      >
                        <span
                          className="size-2.5 rounded-full"
                          style={{ background: c.color }}
                        />
                        <span className="flex-1 truncate">{c.name}</span>
                        {book.collections.includes(c.id) && <Check className="size-3.5" />}
                      </DropdownMenuItem>
                    ))}
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:bg-destructive/10"
                  onClick={() => setConfirm(true)}
                >
                  <Trash2 /> Kütüphaneden kaldır
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
            <span className="text-[10px] tabular-nums text-muted-foreground">{percent}%</span>
          </div>
        </div>
      </div>

      <RenameBookDialog key={`${book.id}-${book.title}`} book={book} open={rename} onOpenChange={setRename} />
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Kitabı kaldır?</DialogTitle>
            <DialogDescription>
              &quot;{book.title}&quot; ve bu kitaba ait notlar, alıntılar ve okuma geçmişi
              cihazından silinecek. Bu işlem geri alınamaz.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Vazgeç
            </Button>
            <Button variant="destructive" onClick={() => void remove()}>
              <Trash2 className="size-4" /> Kaldır
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
