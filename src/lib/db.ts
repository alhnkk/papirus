"use client";

import Dexie, { type Table } from "dexie";
import type {
  Book,
  Bookmark,
  Collection,
  Highlight,
  ReadingSession,
} from "./types";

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
  await db.transaction(
    "rw",
    [db.books, db.sessions, db.highlights, db.bookmarks],
    async () => {
      await db.books.delete(bookId);
      await db.sessions.where("bookId").equals(bookId).delete();
      await db.highlights.where("bookId").equals(bookId).delete();
      await db.bookmarks.where("bookId").equals(bookId).delete();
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
    books: books.map(({ blob: _blob, ...rest }) => rest),
    sessions,
    highlights,
    bookmarks,
    collections,
  };
}
