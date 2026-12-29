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
              scaleX: [1, 1.32, 0.82, 1.1, 0.96, 1],
              scaleY: [1, 0.72, 1.24, 0.92, 1.04, 1],
            }
      }
      transition={{
        duration: prefersReducedMotion ? 0 : 0.48,
        times: [0, 0.2, 0.45, 0.68, 0.85, 1],
        ease: [0.22, 1, 0.36, 1],
      }}
      whileTap={prefersReducedMotion ? undefined : { scaleX: 1.14, scaleY: 0.88 }}
      className="glass-surface-subtle glass-interactive relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-primary origin-center"
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="moon"
            initial={prefersReducedMotion ? false : { rotate: -70, scale: 0.5, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { rotate: 70, scale: 0.5, opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
            className="flex items-center justify-center text-[#56CCF2]"
          >
            <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={prefersReducedMotion ? false : { rotate: 70, scale: 0.5, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { rotate: -70, scale: 0.5, opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
            className="flex items-center justify-center text-[#007BA7]"
          >
            <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
