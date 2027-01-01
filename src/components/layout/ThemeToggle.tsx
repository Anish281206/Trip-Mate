"use client";

import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/AppProviders";

export function ThemeToggle() {
  const { theme, mounted, toggleTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const [pulseKey, setPulseKey] = useState(0);

  const isDark = mounted ? theme === "dark" : false;

  const handleToggle = () => {
    setPulseKey((k) => k + 1);
    toggleTheme();
  };

  return (
    <motion.button
      key={pulseKey}
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      title={isDark ? "Light mode" : "Dark mode"}
      initial={false}
      animate={
        prefersReducedMotion || pulseKey === 0
          ? { scaleX: 1, scaleY: 1 }
          : {
              scaleX: [1, 1.3, 0.84, 1.08, 0.97, 1],
              scaleY: [1, 0.74, 1.22, 0.93, 1.03, 1],
            }
      }
      transition={{
        duration: prefersReducedMotion ? 0 : 0.44,
        times: [0, 0.2, 0.45, 0.68, 0.85, 1],
        ease: [0.22, 1, 0.36, 1],
      }}
      whileTap={prefersReducedMotion ? undefined : { scaleX: 1.12, scaleY: 0.9 }}
      className="glass-surface-subtle glass-interactive relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-ink-secondary hover:text-ink-primary origin-center"
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="moon"
            initial={prefersReducedMotion ? false : { rotate: -60, scale: 0.6, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { rotate: 60, scale: 0.6, opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            className="flex items-center justify-center"
          >
            <Moon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={prefersReducedMotion ? false : { rotate: 60, scale: 0.6, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { rotate: -60, scale: 0.6, opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            className="flex items-center justify-center"
          >
            <Sun className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
