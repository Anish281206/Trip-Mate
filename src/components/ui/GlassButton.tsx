import React from "react";
import { cn } from "@/lib/utils";

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap cursor-pointer",
          "transition-all duration-200 active:scale-[0.97] disabled:opacity-55 disabled:pointer-events-none",
          size === "sm" && "h-9 px-3.5 text-sm",
          size === "md" && "h-11 px-5 text-sm",
          size === "lg" && "h-12 px-6 text-base",
          variant === "primary" &&
            "bg-[#007BA7] text-white border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_10px_24px_-8px_rgba(0,123,167,0.58)] hover:bg-[#006388] dark:hover:bg-[#0a93c4]",
          variant === "secondary" &&
            "glass-surface-subtle glass-interactive text-ink-primary hover:bg-white/75 dark:hover:bg-white/12",
          variant === "ghost" &&
            "bg-transparent text-ink-secondary hover:text-ink-primary hover:bg-[#007BA7]/10 dark:hover:bg-white/10",
          className
        )}
        {...props}
      />
    );
  }
);

GlassButton.displayName = "GlassButton";
