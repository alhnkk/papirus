"use client";

import Dexie, { type Table } from "dexie";
import type {
  Book,
  Bookmark,
  Collection,
  Highlight,
  ReadingSession,
} from "./types";
import { uid } from "./utils";

class ShelfDatabase extends Dexie {
  books!: Table<Book, string>;
  sessions!: Table<ReadingSession, number>;
  highlights!: Table<Highlight, string>;
  bookmarks!: Table<Bookmark, string>;
  collections!: Table<Collection, string>;

  constructor() {
    super("papirus-shelf");
    this.version(1).stores({
      books:
        "id, title, author, format, addedAt, lastOpenedAt, favorite, status, *collections",
      sessions: "++id, bookId, date, startedAt",
      highlights: "id, bookId, createdAt, color",
      bookmarks: "id, bookId, createdAt",
      collections: "id, name, createdAt",
    });
    this.version(2)
      .stores({
        books:
          "id, title, author, format, addedAt, lastOpenedAt, favorite, status, updatedAt, *collections",
        sessions: "++id, &syncId, bookId, date, startedAt, updatedAt",
        highlights: "id, bookId, createdAt, color, updatedAt",
        bookmarks: "id, bookId, createdAt, updatedAt",
        collections: "id, name, createdAt, updatedAt",
      })
      .upgrade(async (tx) => {
        const now = Date.now();
        await tx
          .table("books")
          .toCollection()
          .modify((b: Book) => {
            if (typeof b.updatedAt !== "number") b.updatedAt = b.lastOpenedAt ?? b.addedAt ?? now;
          });
        await tx
          .table("sessions")
          .toCollection()
          .modify((s: ReadingSession) => {
            if (!s.syncId) s.syncId = uid();
            if (typeof s.updatedAt !== "number") s.updatedAt = s.endedAt ?? now;
          });
        await tx
          .table("highlights")
          .toCollection()
          .modify((h: Highlight) => {
            if (typeof h.updatedAt !== "number") h.updatedAt = h.createdAt ?? now;
          });
        await tx
          .table("bookmarks")
          .toCollection()
          .modify((b: Bookmark) => {
            if (typeof b.updatedAt !== "number") b.updatedAt = b.createdAt ?? now;
          });
        await tx
          .table("collections")
          .toCollection()
          .modify((c: Collection) => {
            if (typeof c.updatedAt !== "number") c.updatedAt = c.createdAt ?? now;
          });
      });
  }
}

let instance: ShelfDatabase | null = null;

export function getDb() {
  if (typeof window === "undefined") {
    throw new Error("Veritabanı yalnızca tarayıcıda kullanılabilir.");
  }
  if (!instance) instance = new ShelfDatabase();
  return instance;
}

export async function deleteBookDeep(bookId: string) {
  const db = getDb();
  const now = Date.now();
  await db.transaction(
    "rw",
    [db.books, db.sessions, db.highlights, db.bookmarks],
    async () => {
      await db.books.update(bookId, { deleted: true, updatedAt: now, blob: new Blob() });
      await db.sessions
        .where("bookId")
        .equals(bookId)
        .modify({ deleted: true, updatedAt: now });
      await db.highlights
        .where("bookId")
        .equals(bookId)
        .modify({ deleted: true, updatedAt: now });
      await db.bookmarks
        .where("bookId")
        .equals(bookId)
        .modify({ deleted: true, updatedAt: now });
    },
  );
}

export async function exportLibrary() {
  const db = getDb();
  const [books, sessions, highlights, bookmarks, collections] = await Promise.all([
    db.books.toArray(),
    db.sessions.toArray(),
    db.highlights.toArray(),
    db.bookmarks.toArray(),
    db.collections.toArray(),
  ]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    books: books
      .filter((b) => !b.deleted)
      .map(({ blob: _blob, ...rest }) => rest),
    sessions: sessions.filter((s) => !s.deleted),
    highlights: highlights.filter((h) => !h.deleted),
    bookmarks: bookmarks.filter((b) => !b.deleted),
    collections: collections.filter((c) => !c.deleted),
  };
}
