"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function Spotlight({
  className,
  color = "rgba(15,118,110,0.16)",
}: {
  className?: string;
  color?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 50, y: 20 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const parent = el.parentElement;
    if (!parent) return;
    const onMove = (e: MouseEvent) => {
      const rect = parent.getBoundingClientRect();
      setPos({
        x: ((e.clientX - rect.left) / rect.width) * 100,
        y: ((e.clientY - rect.top) / rect.height) * 100,
      });
    };
    parent.addEventListener("mousemove", onMove);
    return () => parent.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 transition-opacity", className)}
      style={{
        background: `radial-gradient(600px circle at ${pos.x}% ${pos.y}%, ${color}, transparent 65%)`,
      }}
    />
  );
}

export function Aurora({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="animate-aurora absolute -left-24 -top-32 size-[26rem] rounded-full bg-primary/25 blur-3xl" />
      <div className="animate-aurora absolute -right-20 top-10 size-[22rem] rounded-full bg-accent/25 blur-3xl [animation-delay:-6s]" />
      <div className="animate-aurora absolute bottom-0 left-1/3 size-[20rem] rounded-full bg-sky-400/20 blur-3xl [animation-delay:-12s]" />
    </div>
  );
}

export function Marquee({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("group relative flex overflow-hidden", className)}>
      <div className="animate-marquee flex shrink-0 gap-3 pr-3 group-hover:[animation-play-state:paused]">
        {children}
        {children}
      </div>
    </div>
  );
}

export function ShimmerText({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "animate-shimmer bg-[linear-gradient(110deg,var(--foreground)_35%,var(--primary)_50%,var(--foreground)_65%)] bg-clip-text text-transparent",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function BorderBeam({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit] [background:linear-gradient(120deg,transparent_35%,color-mix(in_oklab,var(--primary)_55%,transparent)_50%,transparent_65%)] [mask:linear-gradient(#000_0_0)_content-box,linear-gradient(#000_0_0)] [mask-composite:exclude] p-px opacity-0 transition-opacity duration-500 group-hover:opacity-100",
        className,
      )}
    />
  );
}

export function NumberTicker({ value, className }: { value: number; className?: string }) {
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);

  useEffect(() => {
    const from = prev.current;
    const to = value;
    prev.current = value;
    if (from === to) return;
    const start = performance.now();
    const duration = 700;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <span className={className}>{display}</span>;
}
