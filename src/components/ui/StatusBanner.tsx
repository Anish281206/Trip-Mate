import React from "react";
import { AlertCircle, Clock, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StatusBannerProps {
  tone?: "info" | "warning" | "error";
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function StatusBanner({
  tone = "info",
  title,
  children,
  className,
}: StatusBannerProps) {
  const Icon =
    tone === "error" ? AlertCircle : tone === "warning" ? Clock : Info;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "glass-surface-subtle flex items-start gap-3 rounded-2xl px-4 py-3 text-sm",
        tone === "info" && "border-[#007BA7]/30 text-ink-primary",
        tone === "warning" &&
          "border-amber-500/40 bg-amber-50/70 text-amber-950 dark:bg-amber-950/35 dark:text-amber-100",
        tone === "error" &&
          "border-rose-500/40 bg-rose-50/75 text-rose-950 dark:bg-rose-950/35 dark:text-rose-100",
        className
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 h-4 w-4 shrink-0",
          tone === "info" && "text-[#007BA7] dark:text-[#56CCF2]",
          tone === "warning" && "text-amber-600 dark:text-amber-400",
          tone === "error" && "text-rose-600 dark:text-rose-400"
        )}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1 space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="leading-relaxed opacity-95">{children}</div>
      </div>
    </div>
  );
}
