"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { GlassCard } from "@/components/ui/GlassCard";
import { LoginForm } from "./LoginForm";
import { SignupForm } from "./SignupForm";
import { cn } from "@/lib/utils";

export type AuthMode = "login" | "signup";

interface AuthCardProps {
  initialMode: AuthMode;
  nextPath: string;
  initialError?: string | null;
}

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 56 : -56,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -56 : 56,
    opacity: 0,
  }),
};

export function AuthCard({ initialMode, nextPath, initialError }: AuthCardProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  // direction: 1 = sliding forward (login -> signup), -1 = sliding back (signup -> login)
  const [direction, setDirection] = useState(initialMode === "signup" ? 1 : -1);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        router.replace(nextPath);
      }
    });
  }, [nextPath, router]);

  useEffect(() => {
    setDirection(initialMode === "signup" ? 1 : -1);
    setMode(initialMode);
  }, [initialMode]);

  const switchMode = (next: AuthMode) => {
    if (next === mode) return;
    setDirection(next === "signup" ? 1 : -1);
    setMode(next);

    // Keep URL shareable without reloading the page
    const url = new URL(window.location.href);
    url.searchParams.set("mode", next);
    url.searchParams.delete("error");
    window.history.replaceState({}, "", url.toString());
  };

  return (
    <GlassCard variant="strong" className="mx-auto w-full max-w-md overflow-hidden p-6 sm:p-8">
      <div className="mb-6 space-y-2 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="text-sm text-ink-secondary">
          {mode === "login"
            ? "Sign in to access your saved itineraries and AI planner chats."
            : "Join Tripmate to save itineraries, compare live deals, and plan with AI."}
        </p>
      </div>

      {/* Animated Login / Sign up segmented toggle */}
      <div
        role="tablist"
        aria-label="Authentication mode"
        className="glass-surface-subtle relative mb-6 grid grid-cols-2 rounded-full p-1"
      >
        {(["login", "signup"] as const).map((tab) => {
          const active = mode === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchMode(tab)}
              className={cn(
                "relative isolate z-10 h-10 cursor-pointer rounded-full text-sm font-semibold transition-colors",
                active
                  ? "text-white"
                  : "text-ink-secondary hover:text-ink-primary"
              )}
            >
              {active ? (
                <motion.span
                  layoutId="auth-mode-pill"
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 32 }
                  }
                  className="absolute inset-0 z-0 rounded-full bg-[#007BA7] shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_6px_16px_-6px_rgba(0,123,167,0.68)]"
                  aria-hidden="true"
                />
              ) : null}
              <span className="relative z-10">
                {tab === "login" ? "Log in" : "Sign up"}
              </span>
            </button>
          );
        })}
      </div>

      {/* Horizontal slide transition between Login and Sign up */}
      <div className="relative overflow-hidden">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={mode}
            custom={direction}
            variants={prefersReducedMotion ? undefined : slideVariants}
            initial={prefersReducedMotion ? { opacity: 1 } : "enter"}
            animate={prefersReducedMotion ? { opacity: 1 } : "center"}
            exit={prefersReducedMotion ? { opacity: 0 } : "exit"}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {mode === "login" ? (
              <LoginForm
                nextPath={nextPath}
                onSwitchToSignup={() => switchMode("signup")}
                initialError={initialError}
              />
            ) : (
              <SignupForm
                nextPath={nextPath}
                onSwitchToLogin={() => switchMode("login")}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </GlassCard>
  );
}
