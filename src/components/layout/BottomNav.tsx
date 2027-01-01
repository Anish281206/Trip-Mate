"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Compass, Home, Route } from "lucide-react";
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
    icon: Route,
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
      style={{ bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
      className="fixed inset-x-0 z-50 flex justify-center px-4 pointer-events-none will-change-transform"
    >
      <ul className="glass-surface-strong pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-1 rounded-2xl p-1.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);

          return (
            <li key={href}>
              <Link
                href={href}
                prefetch
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative isolate z-10 flex h-10 items-center gap-2 rounded-[10px] px-3 text-xs font-medium transition-colors duration-150 sm:px-4 sm:text-sm",
                  active
                    ? "text-white"
                    : "text-ink-secondary hover:text-ink-primary"
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="bottom-nav-active-pill"
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.24,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="absolute inset-0 z-0 rounded-[10px] bg-[#007BA7] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
                    aria-hidden="true"
                  />
                ) : null}
                <Icon
                  className="relative z-10 h-4 w-4 shrink-0"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="relative z-10 whitespace-nowrap">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
