import React from "react";
import { cn } from "@/lib/utils";

export function TripmateMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-black/8 dark:border-white/10",
        className
      )}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo.png"
        alt=""
        width={32}
        height={32}
        className="h-full w-full object-cover"
      />
    </span>
  );
}

export function TripmateLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <TripmateMark />
      <span className="text-base font-semibold leading-none text-ink-primary sm:text-lg">
        Tripmate
      </span>
    </span>
  );
}
