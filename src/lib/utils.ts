import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function withAlpha(color: string, alpha: number) {
  const hex = color.trim().replace("#", "");
  const expand = (value: string) =>
    value.length === 1 ? `${value}${value}` : value;
  if (hex.length === 3 || hex.length === 6) {
    const r = parseInt(expand(hex.slice(0, hex.length / 3)), 16);
    const g = parseInt(expand(hex.slice(hex.length / 3, (hex.length / 3) * 2)), 16);
    const b = parseInt(expand(hex.slice((hex.length / 3) * 2)), 16);
    if ([r, g, b].every((n) => Number.isFinite(n))) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return color;
}

export function formatBytes(bytes: number) {
  if (!bytes) return "0 KB";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatDuration(totalSeconds: number) {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} sa ${m} dk`;
  if (m > 0) return `${m} dk`;
  return `${s} sn`;
}

export function formatMinutes(totalSeconds: number) {
  return Math.round(totalSeconds / 60);
}

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function dayKeyOffset(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return todayKey(d);
}

export function relativeDate(ts?: number) {
  if (!ts) return "Hiç açılmadı";
  const diff = Date.now() - ts;
  const day = 86400000;
  if (diff < 60000) return "Az önce";
  if (diff < 3600000) return `${Math.floor(diff / 60000)} dk önce`;
  if (diff < day) return `${Math.floor(diff / 3600000)} sa önce`;
  if (diff < day * 7) return `${Math.floor(diff / day)} gün önce`;
  return new Date(ts).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function initials(text: string) {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase("tr-TR"))
    .join("");
}

export function hashString(input: string) {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h << 5) - h + input.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}
