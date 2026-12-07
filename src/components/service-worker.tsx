"use client";

import { useEffect } from "react";
import { BASE_PATH } from "@/lib/base-path";

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;
    const timer = window.setTimeout(() => {
      navigator.serviceWorker
        .register(`${BASE_PATH}/sw.js`, { scope: `${BASE_PATH}/` })
        .catch(() => {
          /* offline cache is optional */
        });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
