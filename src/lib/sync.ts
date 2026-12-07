"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getDb } from "./db";
import { getSupabase, BOOKS_BUCKET } from "./supabase";
import { DEFAULT_SETTINGS, type AppSettings, type Book } from "./types";

const CURSOR_KEY = (userId: string) => `papirus.sync.${userId}`;
const SETTINGS_KEY = "papirus.settings.v1";
const SETTINGS_STAMP_KEY = "papirus.settings.updatedAt";
export const SETTINGS_SYNC_EVENT = "papirus:settings-synced";

type Cursor = {
  pushedAt: number;
  pulledAt: number;
  uploaded: Record<string, number>;
};

function readCursor(userId: string): Cursor {
  try {
    const raw = window.localStorage.getItem(CURSOR_KEY(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Cursor>;
      return {
        pushedAt: parsed.pushedAt ?? 0,
        pulledAt: parsed.pulledAt ?? 0,
        uploaded: parsed.uploaded ?? {},
      };
    }
  } catch {
    /* ignore */
  }
  return { pushedAt: 0, pulledAt: 0, uploaded: {} };
}

function writeCursor(userId: string, cursor: Cursor) {
  try {
    window.localStorage.setItem(CURSOR_KEY(userId), JSON.stringify(cursor));
  } catch {
    /* ignore */
  }
}

function chunk<T>(rows: T[], size = 200): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}

function ext(format: string) {
  return format === "epub" ? "epub" : format === "pdf" ? "pdf" : "txt";
}

export function storagePathFor(userId: string, book: Book) {
  return `${userId}/${book.id}.${ext(book.format)}`;
}

async function pushTables(userId: string, since: number) {
  const supabase = getSupabase();
  if (!supabase) return;
  const db = getDb();

  const books = (await db.books.toArray()).filter((b) => b.updatedAt > since);
  for (const part of chunk(books)) {
    const { error } = await supabase.from("books").upsert(
      part.map((b) => ({
        user_id: userId,
        id: b.id,
        title: b.title,
        author: b.author,
        format: b.format,
        size: b.size,
        added_at: b.addedAt,
        last_opened_at: b.lastOpenedAt ?? null,
        progress: b.progress,
        location: b.location ?? null,
        page: b.page,
        total_pages: b.totalPages,
        cover: b.cover ?? null,
        favorite: b.favorite,
        status: b.status,
        collections: b.collections,
        rating: b.rating ?? null,
        text_content: b.text ?? null,
        storage_path: b.deleted ? null : storagePathFor(userId, b),
        updated_at: b.updatedAt,
        deleted: Boolean(b.deleted),
      })),
      { onConflict: "user_id,id" },
    );
    if (error) throw error;
  }

  const sessions = (await db.sessions.toArray()).filter((s) => s.updatedAt > since);
  for (const part of chunk(sessions)) {
    const { error } = await supabase.from("sessions").upsert(
      part.map((s) => ({
        user_id: userId,
        sync_id: s.syncId,
        book_id: s.bookId,
        date: s.date,
        seconds: s.seconds,
        started_at: s.startedAt,
        ended_at: s.endedAt,
        updated_at: s.updatedAt,
        deleted: Boolean(s.deleted),
      })),
      { onConflict: "user_id,sync_id" },
    );
    if (error) throw error;
  }

  const highlights = (await db.highlights.toArray()).filter((h) => h.updatedAt > since);
  for (const part of chunk(highlights)) {
    const { error } = await supabase.from("highlights").upsert(
      part.map((h) => ({
        user_id: userId,
        id: h.id,
        book_id: h.bookId,
        cfi: h.cfi ?? null,
        page: h.page ?? null,
        text: h.text,
        note: h.note ?? null,
        color: h.color,
        chapter: h.chapter ?? null,
        percent: h.percent,
        created_at: h.createdAt,
        updated_at: h.updatedAt,
        deleted: Boolean(h.deleted),
      })),
      { onConflict: "user_id,id" },
    );
    if (error) throw error;
  }

  const bookmarks = (await db.bookmarks.toArray()).filter((b) => b.updatedAt > since);
  for (const part of chunk(bookmarks)) {
    const { error } = await supabase.from("bookmarks").upsert(
      part.map((b) => ({
        user_id: userId,
        id: b.id,
        book_id: b.bookId,
        cfi: b.cfi ?? null,
        page: b.page ?? null,
        label: b.label,
        percent: b.percent,
        created_at: b.createdAt,
        updated_at: b.updatedAt,
        deleted: Boolean(b.deleted),
      })),
      { onConflict: "user_id,id" },
    );
    if (error) throw error;
  }

  const collections = (await db.collections.toArray()).filter((c) => c.updatedAt > since);
  for (const part of chunk(collections)) {
    const { error } = await supabase.from("collections").upsert(
      part.map((c) => ({
        user_id: userId,
        id: c.id,
        name: c.name,
        color: c.color,
        created_at: c.createdAt,
        updated_at: c.updatedAt,
        deleted: Boolean(c.deleted),
      })),
      { onConflict: "user_id,id" },
    );
    if (error) throw error;
  }
}

async function fetchSince(userId: string, table: string, since: number) {
  const supabase = getSupabase();
  if (!supabase) return [];
  const rows: Record<string, unknown>[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .eq("user_id", userId)
      .gt("updated_at", since)
      .order("updated_at", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    rows.push(...(data as Record<string, unknown>[]));
    if (data.length < pageSize) break;
  }
  return rows;
}

async function pullTables(userId: string, since: number) {
  const db = getDb();

  for (const row of await fetchSince(userId, "books", since)) {
    const id = String(row.id);
    const local = await db.books.get(id);
    const remoteAt = Number(row.updated_at ?? 0);
    if (local && local.updatedAt >= remoteAt) continue;
    const next: Book = {
      id,
      title: String(row.title ?? "Adsız"),
      author: String(row.author ?? ""),
      format: (row.format as Book["format"]) ?? "txt",
      size: Number(row.size ?? 0),
      addedAt: Number(row.added_at ?? remoteAt),
      lastOpenedAt: row.last_opened_at ? Number(row.last_opened_at) : undefined,
      progress: Number(row.progress ?? 0),
      location: (row.location as string | null) ?? null,
      page: Number(row.page ?? 1),
      totalPages: Number(row.total_pages ?? 0),
      cover: (row.cover as string | null) ?? null,
      favorite: Boolean(row.favorite),
      status: (row.status as Book["status"]) ?? "unread",
      collections: Array.isArray(row.collections) ? (row.collections as string[]) : [],
      rating: row.rating ? Number(row.rating) : undefined,
      blob: local?.blob ?? new Blob(),
      text: (row.text_content as string | null) ?? undefined,
      updatedAt: remoteAt,
      deleted: Boolean(row.deleted),
    };
    await db.books.put(next);
  }

  for (const row of await fetchSince(userId, "sessions", since)) {
    const syncId = String(row.sync_id);
    const local = await db.sessions.where("syncId").equals(syncId).first();
    const remoteAt = Number(row.updated_at ?? 0);
    if (local && local.updatedAt >= remoteAt) continue;
    const next = {
      syncId,
      bookId: String(row.book_id ?? ""),
      date: String(row.date ?? ""),
      seconds: Number(row.seconds ?? 0),
      startedAt: Number(row.started_at ?? remoteAt),
      endedAt: Number(row.ended_at ?? remoteAt),
      updatedAt: remoteAt,
      deleted: Boolean(row.deleted),
    };
    if (local?.id !== undefined) await db.sessions.update(local.id, next);
    else await db.sessions.add(next);
  }

  for (const row of await fetchSince(userId, "highlights", since)) {
    const id = String(row.id);
    const local = await db.highlights.get(id);
    const remoteAt = Number(row.updated_at ?? 0);
    if (local && local.updatedAt >= remoteAt) continue;
    await db.highlights.put({
      id,
      bookId: String(row.book_id ?? ""),
      cfi: (row.cfi as string | null) ?? undefined,
      page: row.page ? Number(row.page) : undefined,
      text: String(row.text ?? ""),
      note: (row.note as string | null) ?? undefined,
      color: String(row.color ?? "amber"),
      chapter: (row.chapter as string | null) ?? undefined,
      percent: Number(row.percent ?? 0),
      createdAt: Number(row.created_at ?? remoteAt),
      updatedAt: remoteAt,
      deleted: Boolean(row.deleted),
    });
  }

  for (const row of await fetchSince(userId, "bookmarks", since)) {
    const id = String(row.id);
    const local = await db.bookmarks.get(id);
    const remoteAt = Number(row.updated_at ?? 0);
    if (local && local.updatedAt >= remoteAt) continue;
    await db.bookmarks.put({
      id,
      bookId: String(row.book_id ?? ""),
      cfi: (row.cfi as string | null) ?? undefined,
      page: row.page ? Number(row.page) : undefined,
      label: String(row.label ?? ""),
      percent: Number(row.percent ?? 0),
      createdAt: Number(row.created_at ?? remoteAt),
      updatedAt: remoteAt,
      deleted: Boolean(row.deleted),
    });
  }

  for (const row of await fetchSince(userId, "collections", since)) {
    const id = String(row.id);
    const local = await db.collections.get(id);
    const remoteAt = Number(row.updated_at ?? 0);
    if (local && local.updatedAt >= remoteAt) continue;
    await db.collections.put({
      id,
      name: String(row.name ?? ""),
      color: String(row.color ?? "#0f766e"),
      createdAt: Number(row.created_at ?? remoteAt),
      updatedAt: remoteAt,
      deleted: Boolean(row.deleted),
    });
  }
}

async function syncFiles(userId: string, cursor: Cursor) {
  const supabase = getSupabase();
  if (!supabase) return cursor;
  const db = getDb();
  const uploaded = { ...cursor.uploaded };

  const books = await db.books.toArray();
  for (const book of books) {
    if (book.deleted) continue;
    const path = storagePathFor(userId, book);
    const signature = book.size;
    const already = uploaded[book.id];
    const hasLocal = book.blob && book.blob.size > 0;

    if (hasLocal && already !== signature) {
      const { error } = await supabase.storage
        .from(BOOKS_BUCKET)
        .upload(path, book.blob, { upsert: true, contentType: "application/octet-stream" });
      if (!error) {
        uploaded[book.id] = signature;
        await supabase
          .from("books")
          .update({ storage_path: path })
          .eq("user_id", userId)
          .eq("id", book.id);
      }
      continue;
    }

    if (!hasLocal && already === undefined) {
      const { data, error } = await supabase.storage.from(BOOKS_BUCKET).download(path);
      if (!error && data) {
        await db.books.update(book.id, { blob: data });
        uploaded[book.id] = signature;
      }
    }
  }

  return { ...cursor, uploaded };
}

async function syncSettings(userId: string) {
  const supabase = getSupabase();
  if (!supabase) return;
  const localRaw = window.localStorage.getItem(SETTINGS_KEY);
  const localSettings: AppSettings = localRaw
    ? { ...DEFAULT_SETTINGS, ...(JSON.parse(localRaw) as Partial<AppSettings>) }
    : DEFAULT_SETTINGS;
  const localAt = Number(window.localStorage.getItem(SETTINGS_STAMP_KEY) ?? 0);

  const { data, error } = await supabase
    .from("profiles")
    .select("settings, updated_at, display_name")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;

  const remoteAt = Number(data?.updated_at ?? 0);
  if (data && remoteAt > localAt) {
    const remote = { ...DEFAULT_SETTINGS, ...((data.settings ?? {}) as Partial<AppSettings>) };
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(remote));
    window.localStorage.setItem(SETTINGS_STAMP_KEY, String(remoteAt));
    window.dispatchEvent(new Event(SETTINGS_SYNC_EVENT));
    return;
  }

  if (localAt > remoteAt) {
    const now = Date.now();
    const { error: upsertError } = await supabase.from("profiles").upsert(
      {
        id: userId,
        display_name: localSettings.displayName,
        settings: localSettings,
        updated_at: now,
      },
      { onConflict: "id" },
    );
    if (upsertError) throw upsertError;
    window.localStorage.setItem(SETTINGS_STAMP_KEY, String(now));
  }
}

export type SyncResult = { ok: boolean; error?: string; at: number };

let running: Promise<SyncResult> | null = null;

export async function runSync(userId: string): Promise<SyncResult> {
  if (running) return running;
  running = (async () => {
    const supabase = getSupabase();
    if (!supabase) return { ok: false, error: "Senkronizasyon yapılandırılmamış.", at: Date.now() };
    const startedAt = Date.now();
    const cursor = readCursor(userId);
    try {
      await pushTables(userId, cursor.pushedAt);
      await pullTables(userId, cursor.pulledAt);
      const next = await syncFiles(userId, cursor);
      await syncSettings(userId);
      writeCursor(userId, { ...next, pushedAt: startedAt, pulledAt: startedAt });
      return { ok: true, at: startedAt };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { ok: false, error: message, at: startedAt };
    } finally {
      running = null;
    }
  })();
  return running;
}

export function markSettingsDirty() {
  try {
    window.localStorage.setItem(SETTINGS_STAMP_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}

export type SyncPhase = "idle" | "syncing" | "ok" | "error";

export function useSyncEngine(userId: string | null) {
  const [phase, setPhase] = useState<SyncPhase>("idle");
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  const sync = useCallback(async () => {
    if (!userId || busy.current) return;
    busy.current = true;
    setPhase("syncing");
    const result = await runSync(userId);
    busy.current = false;
    if (result.ok) {
      setPhase("ok");
      setLastSyncAt(result.at);
      setError(null);
    } else {
      setPhase("error");
      setError(result.error ?? "Bilinmeyen hata");
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setPhase("idle");
      return;
    }
    void sync();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void sync();
    }, 60000);
    const onFocus = () => void sync();
    const onOnline = () => void sync();
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
    };
  }, [userId, sync]);

  return { phase, lastSyncAt, error, sync };
}
