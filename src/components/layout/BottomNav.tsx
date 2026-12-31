"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Compass, Home, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Home",
    icon: Home,
    match: (pathname: string) => pathname === "/",
  },
  {
    href: "/planner",
    label: "AI Planner",
    icon: Sparkles,
    match: (pathname: string) => pathname.startsWith("/planner"),
  },
  {
    href: "/explore",
    label: "Explore",
    icon: Compass,
    match: (pathname: string) => pathname.startsWith("/explore"),
  },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  return (
    <nav
      aria-label="Primary navigation"
      className="bottom-safe-nav fixed inset-x-0 z-40 flex justify-center px-4 pointer-events-none"
    >
      <ul className="glass-surface-strong pointer-events-auto flex items-center gap-1 rounded-full p-1.5 sm:gap-1.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);

          return (
            <li key={href}>
              <Link
                href={href}
                prefetch
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative isolate z-10 flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors sm:px-5",
                  active
                    ? "text-white"
                    : "text-ink-secondary hover:text-ink-primary"
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="bottom-nav-active-pill"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 z-0 rounded-full bg-[#007BA7] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_18px_-6px_rgba(0,123,167,0.68)]"
                    aria-hidden="true"
                  />
                ) : null}
                <Icon className="relative z-10 h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span className="relative z-10 whitespace-nowrap">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
