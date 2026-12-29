import React from "react";
import { cn } from "@/lib/utils";

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "strong" | "subtle";
  interactive?: boolean;
}

export function GlassCard({
  className,
  variant = "default",
  interactive = false,
  ...props
}: GlassCardProps) {
  return (
    <div
      className={cn(
        "rounded-3xl p-5 sm:p-6",
        variant === "default" && "glass-surface",
        variant === "strong" && "glass-surface-strong",
        variant === "subtle" && "glass-surface-subtle",
        interactive && "glass-interactive hover:-translate-y-0.5",
        className
      )}
      {...props}
    />
  );
}
