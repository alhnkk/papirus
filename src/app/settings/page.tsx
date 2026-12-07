"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Cloud,
  CloudOff,
  Database,
  Download,
  Info,
  Laptop,
  LogIn,
  LogOut,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSettings } from "@/lib/settings";
import { useAuth } from "@/lib/auth";
import { useSyncEngine } from "@/lib/sync";
import { useInstallPrompt } from "@/lib/pwa";
import { exportLibrary, getDb } from "@/lib/db";
import { READER_THEMES } from "@/lib/reader-theme";
import { cn } from "@/lib/utils";

const THEMES = [
  { id: "light", label: "Aydınlık", icon: Sun },
  { id: "dark", label: "Karanlık", icon: Moon },
  { id: "system", label: "Sistem", icon: Laptop },
] as const;

export default function SettingsPage() {
  const router = useRouter();
  const { settings, update, reset } = useSettings();
  const { user, signOut, configured } = useAuth();
  const { phase, lastSyncAt, error, sync } = useSyncEngine(user?.id ?? null);
  const { canInstall, installed, promptInstall } = useInstallPrompt();
  const [confirmClear, setConfirmClear] = useState(false);

  const download = async () => {
    const data = await exportLibrary();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `papirus-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Yedek indirildi", {
      description: "Kitapların kendisi değil, meta veriler ve notlar dışa aktarılır.",
    });
  };

  const clearAll = async () => {
    const db = getDb();
    await Promise.all([
      db.books.clear(),
      db.sessions.clear(),
      db.highlights.clear(),
      db.bookmarks.clear(),
      db.collections.clear(),
    ]);
    setConfirmClear(false);
    toast.success("Kütüphane temizlendi");
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:py-10">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          Tercihler
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight">Ayarlar</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Giriş yaptığında kütüphanen ve okuma verilerin tüm cihazlarında eşitlenir.
        </p>
      </header>

      <Card className="mt-6 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          {user ? <Cloud className="size-4 text-primary" /> : <CloudOff className="size-4 text-primary" />}
          Hesap ve eşitleme
        </h2>

        {!configured ? (
          <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
            Eşitleme yapılandırılmamış. Veriler yalnızca bu cihazda saklanır.
          </p>
        ) : user ? (
          <>
            <div className="mt-3 flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-primary to-emerald-700 font-serif text-base font-semibold text-primary-foreground">
                {(settings.displayName || user.email || "O").slice(0, 1).toLocaleUpperCase("tr-TR")}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium">{user.email}</p>
                <p className="text-[11px] text-muted-foreground">
                  {phase === "syncing"
                    ? "Eşitleniyor..."
                    : phase === "error"
                      ? "Eşitleme hatası"
                      : lastSyncAt
                        ? `Son eşitleme ${new Date(lastSyncAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}`
                        : "Henüz eşitlenmedi"}
                </p>
              </div>
            </div>
            {error && (
              <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-[12px] text-destructive">
                {error}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void sync()} disabled={phase === "syncing"}>
                <Cloud className="size-4" /> Şimdi eşitle
              </Button>
              <Button
                variant="ghost"
                className="text-destructive hover:bg-destructive/10"
                onClick={async () => {
                  await signOut();
                  toast.success("Çıkış yapıldı");
                  router.push("/");
                }}
              >
                <LogOut className="size-4" /> Çıkış yap
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
              Şu an yerel moddasın: veriler yalnızca bu cihazda. Giriş yaparsan ilerleme,
              notlar, istatistikler ve kitap dosyaları cihazlar arasında eşitlenir.
            </p>
            <Button asChild className="mt-3">
              <Link href="/login">
                <LogIn className="size-4" /> Giriş yap veya hesap oluştur
              </Link>
            </Button>
          </>
        )}
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <User className="size-4 text-primary" /> Profil
        </h2>
        <div className="mt-4 flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-emerald-700 font-serif text-lg font-semibold text-primary-foreground">
            {settings.displayName.slice(0, 1).toLocaleUpperCase("tr-TR") || "O"}
          </div>
          <div className="flex-1">
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Görünen ad
            </label>
            <Input
              value={settings.displayName}
              onChange={(e) => update({ displayName: e.target.value.slice(0, 24) })}
              className="mt-1"
              placeholder="Adın"
            />
          </div>
        </div>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="text-sm font-semibold">Görünüm</h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => update({ theme: t.id })}
              className={cn(
                "flex flex-col items-center gap-2 rounded-xl border p-3 text-[12px] font-medium transition",
                settings.theme === t.id
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border text-muted-foreground hover:border-foreground/20",
              )}
            >
              <t.icon className="size-4" />
              {t.label}
            </button>
          ))}
        </div>
      </Card>

      <Card className="mt-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Günlük okuma hedefi</h2>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[12px] font-semibold text-primary tabular-nums">
            {settings.dailyGoalMinutes} dk
          </span>
        </div>
        <Slider
          className="mt-4"
          value={[settings.dailyGoalMinutes]}
          min={5}
          max={180}
          step={5}
          onValueChange={([v]) => update({ dailyGoalMinutes: v })}
        />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[15, 30, 45, 60, 90].map((m) => (
            <button
              key={m}
              onClick={() => update({ dailyGoalMinutes: m })}
              className={cn(
                "rounded-full px-3 py-1 text-[11px] font-medium transition",
                settings.dailyGoalMinutes === m
                  ? "bg-foreground text-background"
                  : "bg-secondary text-muted-foreground",
              )}
            >
              {m} dk
            </button>
          ))}
        </div>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="text-sm font-semibold">Okuyucu varsayılanları</h2>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {READER_THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => update({ readerTheme: t.id })}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-xl border p-2 transition",
                settings.readerTheme === t.id
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-border hover:border-foreground/20",
              )}
            >
              <span
                className="grid h-9 w-full place-items-center rounded-lg font-serif text-sm"
                style={{ background: t.bg, color: t.fg }}
              >
                Aa
              </span>
              <span className="text-[10px] text-muted-foreground">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between text-[12px]">
          <span className="text-muted-foreground">Yazı boyutu</span>
          <span className="font-medium tabular-nums">{settings.fontSize}px</span>
        </div>
        <Slider
          className="mt-2"
          value={[settings.fontSize]}
          min={14}
          max={30}
          step={1}
          onValueChange={([v]) => update({ fontSize: v })}
        />
        <div className="mt-4 flex items-center justify-between text-[12px]">
          <span className="text-muted-foreground">Satır aralığı</span>
          <span className="font-medium tabular-nums">{settings.lineHeight.toFixed(2)}</span>
        </div>
        <Slider
          className="mt-2"
          value={[settings.lineHeight]}
          min={1.3}
          max={2.2}
          step={0.05}
          onValueChange={([v]) => update({ lineHeight: v })}
        />
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Smartphone className="size-4 text-primary" /> Uygulama olarak yükle
        </h2>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
          Papirus&apos;u Chrome&apos;da ana ekranına ekle; tam ekran açılır, çevrimdışı
          kabuğu önbellekte kalır ve tıpkı bir mobil uygulama gibi çalışır.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            onClick={async () => {
              const ok = await promptInstall();
              if (ok) toast.success("Papirus yüklendi");
              else if (!canInstall)
                toast.info("Chrome menüsünden “Uygulamayı yükle” seçeneğini kullan");
            }}
            disabled={installed}
          >
            {installed ? <Check className="size-4" /> : <Download className="size-4" />}
            {installed ? "Yüklü" : canInstall ? "Uygulamayı yükle" : "Nasıl yüklenir?"}
          </Button>
          <span className="text-[11px] text-muted-foreground">
            {installed ? "Ana ekrandan açılıyor" : "Chrome · Edge · Android · iOS Safari"}
          </span>
        </div>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Database className="size-4 text-primary" /> Veriler
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => void download()}>
            <Download className="size-4" /> Yedeği indir (JSON)
          </Button>
          <Button variant="outline" onClick={reset}>
            Ayarları sıfırla
          </Button>
          <Button
            variant="ghost"
            className="text-destructive hover:bg-destructive/10"
            onClick={() => setConfirmClear(true)}
          >
            <Trash2 className="size-4" /> Kütüphaneyi temizle
          </Button>
        </div>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Info className="size-4 text-primary" /> Hakkında
        </h2>
        <ul className="mt-3 space-y-1.5 text-[12px] leading-relaxed text-muted-foreground">
          <li>· EPUB, PDF, TXT ve Markdown desteği; dosyalar IndexedDB&apos;de tutulur.</li>
          <li>
            · Giriş yapılmadığında alıntılar, yer imleri ve ilerleme cihazdan çıkmaz; giriş
            yapıldığında Supabase üzerinden eşitlenir.
          </li>
          <li>· Sesli okuma tarayıcının konuşma motorunu kullanır.</li>
          <li>· Papirus v1.0 · Next.js ile hazırlandı.</li>
        </ul>
      </Card>

      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Her şey silinsin mi?</DialogTitle>
            <DialogDescription>
              Tüm kitaplar, alıntılar, yer imleri ve okuma kayıtları bu cihazdan kalıcı
              olarak silinir. Önce yedek indirmek isteyebilirsin.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmClear(false)}>
              Vazgeç
            </Button>
            <Button variant="destructive" onClick={() => void clearAll()}>
              <Trash2 className="size-4" /> Tümünü sil
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
