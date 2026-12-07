"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Loader2, LogIn, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const { signIn, signUp, configured, user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async (mode: "in" | "up") => {
    setError(null);
    setInfo(null);
    if (!email.trim() || password.length < 6) {
      setError("E-posta ve en az 6 karakterlik bir şifre gir.");
      return;
    }
    setBusy(true);
    const result = mode === "in" ? await signIn(email, password) : await signUp(email, password);
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.needsConfirm) {
      setInfo("Hesap oluşturuldu. E-postana gelen doğrulama bağlantısına tıkladıktan sonra giriş yapabilirsin.");
      return;
    }
    router.push("/");
  };

  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-primary to-emerald-700 text-primary-foreground shadow-soft">
            <BookOpen className="size-5" />
          </span>
          <span>
            <span className="block font-serif text-xl font-semibold leading-none">Papirus</span>
            <span className="mt-1 block text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              okuma kütüphanesi
            </span>
          </span>
        </Link>

        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="font-serif text-xl">Cihazlar arası eşitleme</CardTitle>
            <CardDescription>
              Giriş yaptığında kütüphanen, okuma ilerlemen, notların ve istatistiklerin tüm
              cihazlarında aynı olur.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!configured ? (
              <div className="rounded-xl border border-dashed border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
                Senkronizasyon henüz yapılandırılmadı. Siteyi yayınlarken
                <code className="mx-1 rounded bg-card px-1.5 py-0.5 text-[12px]">
                  NEXT_PUBLIC_SUPABASE_URL
                </code>
                ve
                <code className="mx-1 rounded bg-card px-1.5 py-0.5 text-[12px]">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>
                değerlerini tanımla.
              </div>
            ) : user ? (
              <div className="space-y-3 text-sm">
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">{user.email}</span> hesabıyla
                  giriş yapılmış.
                </p>
                <Button asChild className="w-full">
                  <Link href="/">Kütüphaneye dön</Link>
                </Button>
              </div>
            ) : (
              <Tabs defaultValue="in">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="in">Giriş yap</TabsTrigger>
                  <TabsTrigger value="up">Hesap oluştur</TabsTrigger>
                </TabsList>

                <TabsContent value="in" className="mt-4 space-y-3">
                  <Input
                    type="email"
                    autoComplete="email"
                    placeholder="E-posta"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Input
                    type="password"
                    autoComplete="current-password"
                    placeholder="Şifre"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void submit("in");
                    }}
                  />
                  <Button className="w-full" disabled={busy} onClick={() => void submit("in")}>
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
                    Giriş yap
                  </Button>
                </TabsContent>

                <TabsContent value="up" className="mt-4 space-y-3">
                  <Input
                    type="email"
                    autoComplete="email"
                    placeholder="E-posta"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Şifre (en az 6 karakter)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void submit("up");
                    }}
                  />
                  <Button className="w-full" disabled={busy} onClick={() => void submit("up")}>
                    {busy ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <UserPlus className="size-4" />
                    )}
                    Hesap oluştur
                  </Button>
                </TabsContent>
              </Tabs>
            )}

            {error && (
              <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}
            {info && (
              <p className="mt-3 rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary">
                {info}
              </p>
            )}
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Giriş yapmadan da okuyabilirsin; bu durumda veriler yalnızca bu cihazda kalır.
        </p>
      </div>
    </div>
  );
}
