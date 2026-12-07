import type { AppSettings } from "./types";

export type ReaderPalette = {
  id: AppSettings["readerTheme"];
  label: string;
  bg: string;
  fg: string;
  muted: string;
  accent: string;
  surface: string;
  border: string;
};

export const READER_THEMES: ReaderPalette[] = [
  {
    id: "paper",
    label: "Kâğıt",
    bg: "#fbf8f1",
    fg: "#241f18",
    muted: "#6f6555",
    accent: "#0f766e",
    surface: "#fffdf8",
    border: "#e6ddcc",
  },
  {
    id: "sepia",
    label: "Sepya",
    bg: "#f2e5cd",
    fg: "#3d2f1c",
    muted: "#7a6748",
    accent: "#9a5b13",
    surface: "#f8efdd",
    border: "#e0cfae",
  },
  {
    id: "night",
    label: "Gece",
    bg: "#1a1a1d",
    fg: "#d9d4ca",
    muted: "#948d80",
    accent: "#5eead4",
    surface: "#232327",
    border: "#33333a",
  },
  {
    id: "midnight",
    label: "Gece yarısı",
    bg: "#0b1220",
    fg: "#c3cfe2",
    muted: "#7c8aa3",
    accent: "#7dd3fc",
    surface: "#121c2e",
    border: "#1e2c44",
  },
];

export function getReaderTheme(id: AppSettings["readerTheme"]) {
  return READER_THEMES.find((t) => t.id === id) ?? READER_THEMES[0];
}

export function fontStack(family: AppSettings["fontFamily"]) {
  if (family === "sans") {
    return 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  }
  if (family === "mono") {
    return 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  }
  return '"Literata", "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
}
