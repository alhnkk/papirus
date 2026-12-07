"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { getDb } from "./db";
import type { Book, Bookmark, Collection, Highlight, ReadingSession } from "./types";

export function useBooks() {
  return useLiveQuery(async () => {
    const books = await getDb().books.toArray();
    return books.sort(
      (a, b) => (b.lastOpenedAt ?? b.addedAt) - (a.lastOpenedAt ?? a.addedAt),
    );
  }, []);
}

export function useBook(id: string) {
  return useLiveQuery(() => getDb().books.get(id), [id]);
}

export function useHighlights(bookId?: string) {
  return useLiveQuery(async () => {
    const db = getDb();
    const rows = bookId
      ? await db.highlights.where("bookId").equals(bookId).toArray()
      : await db.highlights.toArray();
    return rows.sort((a, b) => b.createdAt - a.createdAt);
  }, [bookId]);
}

export function useBookmarks(bookId: string) {
  return useLiveQuery(async () => {
    const rows = await getDb().bookmarks.where("bookId").equals(bookId).toArray();
    return rows.sort((a, b) => b.createdAt - a.createdAt);
  }, [bookId]);
}

export function useSessions() {
  return useLiveQuery(async () => {
    const rows = await getDb().sessions.toArray();
    return rows.sort((a, b) => b.startedAt - a.startedAt);
  }, []);
}

export function useCollections() {
  return useLiveQuery(async () => {
    const rows = await getDb().collections.toArray();
    return rows.sort((a, b) => a.createdAt - b.createdAt);
  }, []);
}

export async function saveBook(book: Book) {
  await getDb().books.put(book);
}

export async function patchBook(id: string, patch: Partial<Book>) {
  await getDb().books.update(id, patch);
}

export async function toggleFavorite(book: Book) {
  await patchBook(book.id, { favorite: !book.favorite });
}

export async function setBookStatus(id: string, status: Book["status"]) {
  await patchBook(id, { status });
}

export async function addSession(session: ReadingSession) {
  await getDb().sessions.add(session);
}

export async function addHighlight(highlight: Highlight) {
  await getDb().highlights.put(highlight);
}

export async function removeHighlight(id: string) {
  await getDb().highlights.delete(id);
}

export async function updateHighlight(id: string, patch: Partial<Highlight>) {
  await getDb().highlights.update(id, patch);
}

export async function addBookmark(bookmark: Bookmark) {
  await getDb().bookmarks.put(bookmark);
}

export async function removeBookmark(id: string) {
  await getDb().bookmarks.delete(id);
}

export async function addCollection(name: string, color: string): Promise<Collection> {
  const collection: Collection = {
    id: `col_${Date.now().toString(36)}`,
    name,
    color,
    createdAt: Date.now(),
  };
  await getDb().collections.put(collection);
  return collection;
}

export async function removeCollection(id: string) {
  const db = getDb();
  await db.collections.delete(id);
  const books = await db.books.where("collections").equals(id).toArray();
  await Promise.all(
    books.map((b) =>
      db.books.update(b.id, {
        collections: b.collections.filter((c) => c !== id),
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
  });
}
