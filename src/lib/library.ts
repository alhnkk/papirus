"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { getDb } from "./db";
import { uid } from "./utils";
import type { Book, Bookmark, Collection, Highlight, ReadingSession } from "./types";

export function useBooks() {
  return useLiveQuery(async () => {
    const books = await getDb().books.toArray();
    return books
      .filter((b) => !b.deleted)
      .sort((a, b) => (b.lastOpenedAt ?? b.addedAt) - (a.lastOpenedAt ?? a.addedAt));
  }, []);
}

export function useBook(id: string) {
  return useLiveQuery(async () => {
    const book = await getDb().books.get(id);
    return book && !book.deleted ? book : undefined;
  }, [id]);
}

export function useHighlights(bookId?: string) {
  return useLiveQuery(async () => {
    const db = getDb();
    const rows = bookId
      ? await db.highlights.where("bookId").equals(bookId).toArray()
      : await db.highlights.toArray();
    return rows.filter((h) => !h.deleted).sort((a, b) => b.createdAt - a.createdAt);
  }, [bookId]);
}

export function useBookmarks(bookId: string) {
  return useLiveQuery(async () => {
    const rows = await getDb().bookmarks.where("bookId").equals(bookId).toArray();
    return rows.filter((b) => !b.deleted).sort((a, b) => b.createdAt - a.createdAt);
  }, [bookId]);
}

export function useSessions() {
  return useLiveQuery(async () => {
    const rows = await getDb().sessions.toArray();
    return rows.filter((s) => !s.deleted).sort((a, b) => b.startedAt - a.startedAt);
  }, []);
}

export function useCollections() {
  return useLiveQuery(async () => {
    const rows = await getDb().collections.toArray();
    return rows.filter((c) => !c.deleted).sort((a, b) => a.createdAt - b.createdAt);
  }, []);
}

export async function saveBook(book: Book) {
  await getDb().books.put({ ...book, updatedAt: Date.now() });
}

export async function patchBook(id: string, patch: Partial<Book>) {
  await getDb().books.update(id, { ...patch, updatedAt: Date.now() });
}

export async function toggleFavorite(book: Book) {
  await patchBook(book.id, { favorite: !book.favorite });
}

export async function setBookStatus(id: string, status: Book["status"]) {
  await patchBook(id, { status });
}

export async function addSession(session: Omit<ReadingSession, "syncId" | "updatedAt">) {
  const now = Date.now();
  await getDb().sessions.add({ ...session, syncId: uid(), updatedAt: now });
}

export async function addHighlight(highlight: Omit<Highlight, "updatedAt">) {
  await getDb().highlights.put({ ...highlight, updatedAt: Date.now() });
}

export async function removeHighlight(id: string) {
  await getDb().highlights.update(id, { deleted: true, updatedAt: Date.now() });
}

export async function updateHighlight(id: string, patch: Partial<Highlight>) {
  await getDb().highlights.update(id, { ...patch, updatedAt: Date.now() });
}

export async function addBookmark(bookmark: Omit<Bookmark, "updatedAt">) {
  await getDb().bookmarks.put({ ...bookmark, updatedAt: Date.now() });
}

export async function removeBookmark(id: string) {
  await getDb().bookmarks.update(id, { deleted: true, updatedAt: Date.now() });
}

export async function addCollection(name: string, color: string): Promise<Collection> {
  const now = Date.now();
  const collection: Collection = {
    id: `col_${now.toString(36)}`,
    name,
    color,
    createdAt: now,
    updatedAt: now,
  };
  await getDb().collections.put(collection);
  return collection;
}

export async function removeCollection(id: string) {
  const db = getDb();
  const now = Date.now();
  await db.collections.update(id, { deleted: true, updatedAt: now });
  const books = await db.books.where("collections").equals(id).toArray();
  await Promise.all(
    books.map((b) =>
      db.books.update(b.id, {
        collections: b.collections.filter((c) => c !== id),
        updatedAt: now,
      }),
    ),
  );
}

export async function toggleBookCollection(bookId: string, collectionId: string) {
  const db = getDb();
  const book = await db.books.get(bookId);
  if (!book) return;
  const has = book.collections.includes(collectionId);
  await db.books.update(bookId, {
    collections: has
      ? book.collections.filter((c) => c !== collectionId)
      : [...book.collections, collectionId],
    updatedAt: Date.now(),
  });
}
