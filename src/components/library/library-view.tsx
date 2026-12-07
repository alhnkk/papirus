"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownUp,
  BookOpen,
  FolderPlus,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BookCard } from "./book-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { addCollection, removeCollection } from "@/lib/library";
import type { Book, Collection } from "@/lib/types";
import { cn } from "@/lib/utils";

const FILTERS = [
  { id: "all", label: "Tümü" },
  { id: "reading", label: "Okunuyor" },
  { id: "favorite", label: "Favoriler" },
  { id: "finished", label: "Bitenler" },
  { id: "unread", label: "Yeni" },
] as const;

const SORTS = [
  { id: "recent", label: "Son okunan" },
  { id: "added", label: "Eklenme" },
  { id: "title", label: "Başlık (A-Z)" },
  { id: "progress", label: "İlerleme" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];
type SortId = (typeof SORTS)[number]["id"];

const COLORS = ["#0f766e", "#b45309", "#4338ca", "#be123c", "#4d7c0f", "#7e22ce"];

export function LibraryView({
  books,
  collections,
  onImport,
}: {
  books: Book[];
  collections: Collection[];
  onImport: () => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterId>("all");
  const [sort, setSort] = useState<SortId>("recent");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [activeCollection, setActiveCollection] = useState<string | null>(null);
  const [newCollection, setNewCollection] = useState(false);
  const [collectionName, setCollectionName] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr-TR");
    let list = books.filter((b) => {
      if (q && !`${b.title} ${b.author}`.toLocaleLowerCase("tr-TR").includes(q)) return false;
      if (activeCollection && !b.collections.includes(activeCollection)) return false;
      if (filter === "favorite") return b.favorite;
      if (filter === "finished") return b.status === "finished" || b.progress >= 0.995;
      if (filter === "reading") return b.status === "reading" && b.progress < 0.995;
      if (filter === "unread") return b.progress === 0;
      return true;
    });
    list = [...list].sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title, "tr");
      if (sort === "progress") return b.progress - a.progress;
      if (sort === "added") return b.addedAt - a.addedAt;
      return (b.lastOpenedAt ?? b.addedAt) - (a.lastOpenedAt ?? a.addedAt);
    });
    return list;
  }, [books, query, filter, sort, activeCollection]);

  const createCollection = async () => {
    const name = collectionName.trim();
    if (!name) return;
    await addCollection(name, COLORS[collections.length % COLORS.length]);
    setCollectionName("");
    setNewCollection(false);
    toast.success(`“${name}” koleksiyonu oluşturuldu`);
  };

  return (
    <section className="mt-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Kitap veya yazar ara…"
            className="pl-9 pr-9"
            aria-label="Kütüphanede ara"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-secondary"
              aria-label="Aramayı temizle"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <ArrowDownUp className="size-3.5" />
                {SORTS.find((s) => s.id === sort)?.label}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {SORTS.map((s) => (
                <DropdownMenuItem key={s.id} onClick={() => setSort(s.id)}>
                  {s.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="flex rounded-full border border-border bg-card p-0.5">
            <button
              onClick={() => setView("grid")}
              className={cn(
                "grid size-7 place-items-center rounded-full transition",
                view === "grid" ? "bg-secondary text-foreground" : "text-muted-foreground",
              )}
              aria-label="Izgara görünümü"
            >
              <LayoutGrid className="size-3.5" />
            </button>
            <button
              onClick={() => setView("list")}
              className={cn(
                "grid size-7 place-items-center rounded-full transition",
                view === "list" ? "bg-secondary text-foreground" : "text-muted-foreground",
              )}
              aria-label="Liste görünümü"
            >
              <List className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition",
              filter === f.id
                ? "bg-foreground text-background"
                : "bg-secondary/70 text-muted-foreground hover:text-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
        <span className="mx-1 h-4 w-px shrink-0 bg-border" />
        {collections.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveCollection(activeCollection === c.id ? null : c.id)}
            onDoubleClick={() => void removeCollection(c.id)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition",
              activeCollection === c.id
                ? "border-transparent bg-foreground text-background"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            <span className="size-2 rounded-full" style={{ background: c.color }} />
            {c.name}
          </button>
        ))}
        <button
          onClick={() => setNewCollection(true)}
          className="flex shrink-0 items-center gap-1 rounded-full border border-dashed border-border px-3 py-1.5 text-[13px] text-muted-foreground transition hover:border-primary/40 hover:text-primary"
        >
          <FolderPlus className="size-3.5" /> Koleksiyon
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
          <div className="grid size-14 place-items-center rounded-2xl bg-secondary">
            {books.length === 0 ? (
              <Sparkles className="size-6 text-primary" />
            ) : (
              <Search className="size-6 text-muted-foreground" />
            )}
          </div>
          <h3 className="mt-4 font-serif text-xl font-semibold">
            {books.length === 0 ? "Rafın henüz boş" : "Burada bir şey yok"}
          </h3>
          <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
            {books.length === 0
              ? "İlk kitabını ekle; EPUB, PDF ya da düz metin. Her şey cihazında kalır, hesap gerekmez."
              : "Arama veya filtreleri değiştirmeyi dene."}
          </p>
          {books.length === 0 ? (
            <Button className="mt-5" onClick={onImport}>
              <Plus className="size-4" /> Kitap ekle
            </Button>
          ) : (
            <Button
              variant="outline"
              className="mt-5"
              onClick={() => {
                setQuery("");
                setFilter("all");
                setActiveCollection(null);
              }}
            >
              Filtreleri temizle
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {filtered.length} kitap
              {activeCollection
                ? ` · ${collections.find((c) => c.id === activeCollection)?.name}`
                : ""}
            </p>
            <Badge variant="outline" className="gap-1">
              <BookOpen className="size-3" /> yerel kütüphane
            </Badge>
          </div>

          {view === "grid" ? (
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {filtered.map((book) => (
                <BookCard key={book.id} book={book} collections={collections} />
              ))}
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {filtered.map((book) => (
                <BookCard key={book.id} book={book} collections={collections} view="list" />
              ))}
            </div>
          )}
        </>
      )}

      <Dialog open={newCollection} onOpenChange={setNewCollection}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Yeni koleksiyon</DialogTitle>
            <DialogDescription>
              Kitaplarını raflara ayır: “Okunacaklar”, “İş”, “Gece okumaları”…
            </DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            value={collectionName}
            onChange={(e) => setCollectionName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void createCollection()}
            placeholder="Koleksiyon adı"
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setNewCollection(false)}>
              Vazgeç
            </Button>
            <Button onClick={() => void createCollection()}>Oluştur</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
