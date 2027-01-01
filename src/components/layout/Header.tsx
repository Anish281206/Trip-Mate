"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { resolveDisplayName } from "@/lib/auth/displayName";
import { TripmateLogo } from "./TripmateLogo";
import { ThemeToggle } from "./ThemeToggle";

export interface HeaderUser {
  id: string;
  name: string;
  email: string;
}

export function Header({ initialUser = null }: { initialUser?: HeaderUser | null }) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [user, setUser] = useState<HeaderUser | null>(initialUser);
  const [authReady, setAuthReady] = useState(Boolean(initialUser));
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Read cached browser session locally (0ms network cost) and stay subscribed
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          name: resolveDisplayName(session.user),
          email: session.user.email ?? session.user.phone ?? "",
        });
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setUser(null);
        setMenuOpen(false);
        setAuthReady(true);
        return;
      }

      setUser({
        id: session.user.id,
        name: resolveDisplayName(session.user),
        email: session.user.email ?? session.user.phone ?? "",
      });
      setAuthReady(true);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  // Close profile dropdown on outside click or Escape key
  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
      setUser(null);
      setMenuOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 px-2.5 pt-2.5 sm:px-6 sm:pt-4">
      <div className="glass-surface-strong mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 rounded-full px-3 sm:h-15 sm:gap-3 sm:px-6 2xl:max-w-7xl">
        <Link
          href="/"
          prefetch
          aria-label="Tripmate home"
          className="min-w-0 shrink-0 rounded-full pr-1 transition-opacity hover:opacity-90 sm:pr-2"
        >
          <TripmateLogo />
        </Link>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <ThemeToggle />

          {!authReady ? (
            <div
              className="h-10 w-24 animate-pulse rounded-full bg-[#007BA7]/10 dark:bg-white/10"
              aria-hidden="true"
            />
          ) : user ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="Account menu"
                className="glass-surface-subtle glass-interactive inline-flex h-10 cursor-pointer items-center gap-2 rounded-full pl-1.5 pr-3 text-sm font-medium text-ink-primary"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#007BA7] text-white">
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="hidden max-w-[120px] truncate sm:inline">
                  {user.name}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-ink-secondary transition-transform duration-200 ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {menuOpen ? (
                  <motion.div
                    role="menu"
                    aria-label="Profile options"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, y: 8, scale: 0.96 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 6, scale: 0.96 }
                    }
                    transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
                    className="glass-surface-strong absolute right-0 mt-2.5 w-60 origin-top-right rounded-2xl p-2"
                  >
                    <div className="border-b border-[#007BA7]/15 px-3 py-2.5 dark:border-white/10">
                      <p className="truncate text-sm font-semibold text-ink-primary">
                        {user.name}
                      </p>
                      {user.email ? (
                        <p className="truncate text-xs text-ink-muted">
                          {user.email}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      disabled={signingOut}
                      className="mt-1 flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-700 transition-colors hover:bg-rose-500/12 disabled:opacity-50 dark:text-rose-300 dark:hover:bg-rose-500/20"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      {signingOut ? "Logging out..." : "Log out"}
                    </button>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link
                href="/auth?mode=login"
                prefetch
                className="glass-surface-subtle glass-interactive inline-flex h-9 items-center justify-center rounded-full px-3 text-xs font-semibold text-ink-primary sm:h-10 sm:px-4 sm:text-sm"
              >
                Log in
              </Link>
              <Link
                href="/auth?mode=signup"
                prefetch
                className="inline-flex h-9 items-center justify-center rounded-full border border-white/25 bg-[#007BA7] px-3 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_8px_20px_-8px_rgba(0,123,167,0.62)] transition-all hover:bg-[#006388] dark:hover:bg-[#0a93c4] sm:h-10 sm:px-4 sm:text-sm"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
