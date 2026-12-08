export type BookFormat = "epub" | "pdf" | "txt";
export type BookStatus = "unread" | "reading" | "finished";

export interface Book {
  id: string;
  title: string;
  author: string;
  format: BookFormat;
  size: number;
  addedAt: number;
  lastOpenedAt?: number;
  progress: number;
  location?: string | null;
  page: number;
  totalPages: number;
  cover?: string | null;
  favorite: boolean;
  status: BookStatus;
  collections: string[];
  rating?: number;
  blob: Blob;
  text?: string;
  updatedAt: number;
  deleted?: boolean;
}

export interface ReadingSession {
  id?: number;
  syncId: string;
  bookId: string;
  date: string;
  seconds: number;
  startedAt: number;
  endedAt: number;
  updatedAt: number;
  deleted?: boolean;
}

export interface Highlight {
  id: string;
  bookId: string;
  cfi?: string;
  page?: number;
  text: string;
  note?: string;
  color: string;
  chapter?: string;
  percent: number;
  createdAt: number;
  updatedAt: number;
  deleted?: boolean;
}

export interface Bookmark {
  id: string;
  bookId: string;
  cfi?: string;
  page?: number;
  label: string;
  percent: number;
  createdAt: number;
  updatedAt: number;
  deleted?: boolean;
}

export interface Collection {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  updatedAt: number;
  deleted?: boolean;
}

export interface AppSettings {
  theme: "light" | "dark" | "system";
  dailyGoalMinutes: number;
  readerTheme: "paper" | "sepia" | "night" | "midnight";
  fontFamily: "serif" | "sans" | "mono";
  fontSize: number;
  lineHeight: number;
  margin: number;
  textAlign: "left" | "justify";
  flow: "paginated" | "scrolled";
  pageSound: boolean;
  keepAwake: boolean;
  displayName: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "system",
  dailyGoalMinutes: 30,
  readerTheme: "paper",
  fontFamily: "serif",
  fontSize: 19,
  lineHeight: 1.75,
  margin: 8,
  textAlign: "justify",
  flow: "paginated",
  pageSound: false,
  keepAwake: false,
  displayName: "Okur",
};

export const HIGHLIGHT_COLORS = [
  { id: "amber", value: "#fbbf24", label: "Bal" },
  { id: "emerald", value: "#34d399", label: "Nane" },
  { id: "sky", value: "#60a5fa", label: "Gökyüzü" },
  { id: "rose", value: "#fb7185", label: "Gül" },
  { id: "violet", value: "#a78bfa", label: "Lavanta" },
] as const;

export function resolveHighlightColor(color: string) {
  const found = HIGHLIGHT_COLORS.find((c) => c.id === color || c.value === color);
  return found?.value ?? color;
}
