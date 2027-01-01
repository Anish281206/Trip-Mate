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
          "inline-flex items-center justify-center gap-2 rounded-[10px] font-medium whitespace-nowrap cursor-pointer",
          "transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
          size === "sm" && "h-9 px-3 text-sm",
          size === "md" && "h-10 px-4 text-sm",
          size === "lg" && "h-11 px-5 text-sm",
          variant === "primary" &&
            "bg-[#007BA7] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-[#006388] dark:hover:bg-[#008ec0]",
          variant === "secondary" &&
            "glass-surface-subtle glass-interactive text-ink-primary hover:bg-white/90 dark:hover:bg-white/10",
          variant === "ghost" &&
            "bg-transparent text-ink-secondary hover:text-ink-primary hover:bg-black/5 dark:hover:bg-white/8",
          className
        )}
        {...props}
      />
    );
  }
);

GlassButton.displayName = "GlassButton";
