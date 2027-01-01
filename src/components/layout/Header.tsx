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
    <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6 sm:pt-4">
      <div className="glass-surface-strong mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 rounded-2xl px-4 sm:h-16 sm:px-5 2xl:max-w-7xl">
        <Link
          href="/"
          prefetch
          aria-label="Tripmate home"
          className="min-w-0 shrink-0 rounded-lg py-1 transition-opacity duration-150 hover:opacity-85"
        >
          <TripmateLogo />
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />

          {!authReady ? (
            <div
              className="h-9 w-24 rounded-[10px] bg-black/5 dark:bg-white/6"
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
                className="glass-surface-subtle glass-interactive inline-flex h-9 cursor-pointer items-center gap-2 rounded-[10px] px-2.5 text-sm font-medium text-ink-primary"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#007BA7] text-white">
                  <UserRound className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span className="hidden max-w-[120px] truncate sm:inline">
                  {user.name}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-ink-muted transition-transform duration-150 ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                  strokeWidth={1.5}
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
                        : { opacity: 0, y: 6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 4 }
                    }
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.18,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="glass-surface-strong absolute right-0 mt-2 w-56 origin-top-right rounded-xl p-1.5"
                  >
                    <div className="border-b border-black/8 px-3 py-2 dark:border-white/8">
                      <p className="truncate text-sm font-medium text-ink-primary">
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
                      className="mt-1 flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-rose-700 transition-colors duration-150 hover:bg-rose-500/10 disabled:opacity-50 dark:text-rose-300 dark:hover:bg-rose-500/15"
                    >
                      <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      {signingOut ? "Logging out" : "Log out"}
                    </button>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-center gap-1 sm:gap-2">
              <Link
                href="/auth?mode=login"
                prefetch
                className="inline-flex h-9 items-center justify-center rounded-[10px] px-3 text-sm font-medium text-ink-secondary transition-colors duration-150 hover:text-ink-primary"
              >
                Log in
              </Link>
              <Link
                href="/auth?mode=signup"
                prefetch
                className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[#007BA7] px-3.5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-colors duration-150 hover:bg-[#006388] dark:hover:bg-[#008ec0] sm:px-4"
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
