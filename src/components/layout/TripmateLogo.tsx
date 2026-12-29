import React from "react";
import { cn } from "@/lib/utils";

export function TripmateLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className="relative flex h-9 w-9 items-center justify-center rounded-2xl bg-[#007BA7] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_18px_-6px_rgba(0,123,167,0.65)]"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="9" opacity="0.35" />
          <path d="M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z" fill="currentColor" fillOpacity="0.25" />
          <circle cx="12" cy="12" r="1.25" fill="currentColor" />
        </svg>
      </span>
      <span className="text-lg font-bold tracking-tight text-ink-primary">
        Trip<span className="text-brand-accent">mate</span>
      </span>
    </span>
  );
}
