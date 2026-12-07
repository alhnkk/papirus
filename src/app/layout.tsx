import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SettingsProvider } from "@/lib/settings";
import { AuthProvider } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { ServiceWorkerRegistrar } from "@/components/service-worker";
import { Toaster } from "sonner";
import { asset } from "@/lib/base-path";

export const metadata: Metadata = {
  title: {
    default: "Papirus · Okuma Kütüphanesi",
    template: "%s · Papirus",
  },
  description:
    "EPUB, PDF ve metin dosyalarını cihazında okuyan, notlarını ve okuma alışkanlığını takip eden sakin bir okuma uygulaması.",
  applicationName: "Papirus",
  manifest: asset("/manifest.webmanifest"),
  appleWebApp: {
    capable: true,
    title: "Papirus",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: asset("/icon.svg"), type: "image/svg+xml" },
      { url: asset("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
      { url: asset("/icons/icon-512.png"), sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: asset("/icons/apple-touch-icon.png"), sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f4ed" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0b09" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href={asset("/fonts/literata.css")} />
      </head>
      <body className="min-h-dvh antialiased">
        <AuthProvider>
          <SettingsProvider>
            <AppShell>{children}</AppShell>
            <Toaster
              position="top-center"
              toastOptions={{
                className:
                  "!rounded-2xl !border-border !bg-card !text-card-foreground !shadow-xl",
              }}
            />
            <ServiceWorkerRegistrar />
          </SettingsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
