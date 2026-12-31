import React from "react";
import { cn } from "@/lib/utils";

export function TripmateMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#007BA7] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_6px_14px_-6px_rgba(0,123,167,0.55)]",
        className
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-[18px] w-[18px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="9" opacity="0.35" />
        <path
          d="M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"
          fill="currentColor"
          fillOpacity="0.25"
        />
        <circle cx="12" cy="12" r="1.25" fill="currentColor" />
      </svg>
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
