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
        "rounded-2xl p-5",
        variant === "default" && "glass-surface",
        variant === "strong" && "glass-surface-strong",
        variant === "subtle" && "glass-surface-subtle",
        interactive && "glass-interactive",
        className
      )}
      {...props}
    />
  );
}
