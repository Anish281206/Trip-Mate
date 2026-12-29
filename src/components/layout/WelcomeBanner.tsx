"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, X } from "lucide-react";

export function WelcomeBanner({
  name,
  onDismiss,
}: {
  name: string | null;
  onDismiss: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!name) return;
    const timer = window.setTimeout(onDismiss, 6000);
    return () => window.clearTimeout(timer);
  }, [name, onDismiss]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-22 z-50 flex justify-center px-4"
    >
      <AnimatePresence>
        {name ? (
          <motion.div
            key="welcome-toast"
            role="status"
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: -16, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -12, scale: 0.96 }
            }
            transition={{ duration: prefersReducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="glass-surface-strong pointer-events-auto flex max-w-md items-center gap-3 rounded-full border-[#007BA7]/35 px-4 py-2.5 shadow-xl"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#007BA7] text-white">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold text-ink-primary">
              Welcome back, <span className="text-brand-accent">{name}</span>
            </p>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss welcome message"
              className="ml-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-[#007BA7]/12 hover:text-ink-primary dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
