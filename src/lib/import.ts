"use client";

import type { Book, BookFormat } from "./types";
import { uid } from "./utils";

function detectFormat(file: File): BookFormat | null {
  const name = file.name.toLowerCase();
  if (name.endsWith(".epub")) return "epub";
  if (name.endsWith(".pdf")) return "pdf";
  if (name.endsWith(".txt") || name.endsWith(".md")) return "txt";
  if (file.type === "application/epub+zip") return "epub";
  if (file.type === "application/pdf") return "pdf";
  if (file.type.startsWith("text/")) return "txt";
  return null;
}

function cleanTitle(name: string) {
  return name
    .replace(/\.[^.]+$/, "")
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function blobToDataUrl(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

async function extractEpub(file: File) {
  const ePub = (await import("epubjs")).default;
  const buffer = await file.arrayBuffer();
  const book = ePub(buffer);
  await book.ready;
  const metadata = await book.loaded.metadata;
  let cover: string | null = null;
  try {
    const url = await book.coverUrl();
    if (url) {
      const res = await fetch(url);
      cover = await blobToDataUrl(await res.blob());
    }
  } catch {
    cover = null;
  }
  const title = metadata?.title?.trim() || cleanTitle(file.name);
  const author = metadata?.creator?.trim() || "Bilinmeyen yazar";
  book.destroy();
  return { title, author, cover };
}

async function extractPdf(file: File) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pdf.worker.min.mjs`;
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  let title = cleanTitle(file.name);
  let author = "Bilinmeyen yazar";
  let cover: string | null = null;
  try {
    const meta = await doc.getMetadata();
    const info = meta.info as Record<string, unknown>;
    if (typeof info.Title === "string" && info.Title.trim()) title = info.Title.trim();
    if (typeof info.Author === "string" && info.Author.trim()) author = info.Author.trim();
  } catch {
    /* metadata optional */
  }
  try {
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: 0.6 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      await page.render({ canvasContext: ctx, viewport }).promise;
      cover = canvas.toDataURL("image/jpeg", 0.72);
    }
  } catch {
    cover = null;
  }
  const totalPages = doc.numPages;
  await doc.loadingTask.destroy();
  return { title, author, cover, totalPages };
}

export async function importFile(file: File): Promise<Book> {
  const format = detectFormat(file);
  if (!format) {
    throw new Error(`Desteklenmeyen dosya türü: ${file.name}`);
  }

  const base: Book = {
    id: uid("book"),
    title: cleanTitle(file.name),
    author: "Bilinmeyen yazar",
    format,
    size: file.size,
    addedAt: Date.now(),
    progress: 0,
    location: null,
    page: 1,
    totalPages: 0,
    cover: null,
    favorite: false,
    status: "unread",
    collections: [],
    blob: file,
    updatedAt: Date.now(),
  };

  if (format === "epub") {
    try {
      const meta = await extractEpub(file);
      return { ...base, ...meta };
    } catch {
      return base;
    }
  }

  if (format === "pdf") {
    try {
      const meta = await extractPdf(file);
      return { ...base, ...meta };
    } catch {
      return base;
    }
  }

  const text = await file.text();
  return { ...base, text, totalPages: Math.max(1, Math.ceil(text.length / 1800)) };
}
