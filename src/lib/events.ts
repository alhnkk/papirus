export const IMPORT_EVENT = "papirus:import";

export function openImportDialog() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(IMPORT_EVENT));
}
