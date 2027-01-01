import React from "react";
import { cn } from "@/lib/utils";

export function TripmateMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_6px_14px_-6px_rgba(0,123,167,0.55)]",
        className
      )}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo.png"
        alt=""
        width={36}
        height={36}
        className="h-full w-full object-cover"
      />
    </span>
  );
}

export function TripmateLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <TripmateMark />
      <span className="text-lg font-bold tracking-[-0.02em] text-ink-primary">
        Trip<span className="text-brand-accent">mate</span>
      </span>
    </span>
  );
}
