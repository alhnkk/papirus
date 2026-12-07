import type { MetadataRoute } from "next";
import { asset, BASE_PATH } from "@/lib/base-path";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Papirus · Okuma Kütüphanesi",
    short_name: "Papirus",
    description:
      "EPUB, PDF ve metin dosyalarını cihazında okuyan, notlarını ve okuma alışkanlığını takip eden sakin bir okuma uygulaması.",
    start_url: `${BASE_PATH}/`,
    scope: `${BASE_PATH}/`,
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f7f4ed",
    theme_color: "#0f766e",
    lang: "tr",
    dir: "ltr",
    categories: ["books", "education", "productivity"],
    icons: [
      { src: asset("/icons/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: asset("/icons/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: asset("/icons/maskable-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Kütüphane", url: `${BASE_PATH}/`, description: "Rafına dön" },
      { name: "İstatistik", url: `${BASE_PATH}/stats/`, description: "Okuma alışkanlığın" },
      { name: "Akış", url: `${BASE_PATH}/feed/`, description: "Öne çıkan alıntıların" },
    ],
  };
}
