"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, X } from "lucide-react";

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
      className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4"
    >
      <AnimatePresence>
        {name ? (
          <motion.div
            key="welcome-toast"
            role="status"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.2,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="glass-surface-strong pointer-events-auto flex max-w-md items-center gap-3 rounded-xl px-4 py-2.5"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#007BA7] text-white">
              <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            </span>
            <p className="text-sm font-medium text-ink-primary">
              Welcome back, <span className="text-brand-accent">{name}</span>
            </p>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss welcome message"
              className="ml-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors duration-150 hover:bg-black/5 hover:text-ink-primary dark:hover:bg-white/8"
            >
              <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
