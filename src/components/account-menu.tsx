"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Cloud, LogIn, LogOut, UserRound } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth";
import { useSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

export function AccountMenu({ className }: { className?: string }) {
  const router = useRouter();
  const { user, signOut, configured } = useAuth();
  const { settings } = useSettings();

  if (!configured) return null;

  if (!user) {
    return (
      <Link
        href="/login"
        className={cn(
          "flex items-center gap-2 rounded-xl border border-border/70 bg-card px-3 py-2 text-[11px] font-medium text-muted-foreground transition hover:border-primary/40 hover:text-primary",
          className,
        )}
      >
        <LogIn className="size-3.5 shrink-0" />
        Giriş yap
      </Link>
    );
  }

  const initial = (settings.displayName || user.email || "O").slice(0, 1).toLocaleUpperCase("tr-TR");

  const handleSignOut = async () => {
    await signOut();
    toast.success("Çıkış yapıldı", {
      description: "Veriler bu cihazda kaldı; tekrar giriş yapınca eşitlenir.",
    });
    router.push("/");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-2.5 rounded-xl border border-border/70 bg-card px-2.5 py-2 text-left transition hover:border-primary/40",
            className,
          )}
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-primary to-emerald-700 text-[11px] font-semibold text-primary-foreground">
            {initial}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-medium leading-tight">
              {settings.displayName || "Okur"}
            </span>
            <span className="block truncate text-[10px] leading-tight text-muted-foreground">
              {user.email}
            </span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-[11px] font-normal text-muted-foreground">
          {user.email}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <UserRound className="size-4" /> Hesap ve ayarlar
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/login">
            <Cloud className="size-4" /> Eşitleme durumu
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void handleSignOut()}>
          <LogOut className="size-4" /> Çıkış yap
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
