"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { MotionConfig } from "framer-motion";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { resolveDisplayName } from "@/lib/auth/displayName";
import { WelcomeBanner } from "@/components/layout/WelcomeBanner";

export type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  theme: ResolvedTheme;
  mounted: boolean;
  setTheme: (next: ResolvedTheme) => void;
  toggleTheme: () => void;
  showWelcome: (name: string) => void;
}

const STORAGE_KEY = "tripmate-theme";
const WELCOME_STORAGE_KEY = "tripmate-welcome-name";

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function applyThemeClass(theme: ResolvedTheme) {
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

async function persistThemeToProfile(theme: ResolvedTheme) {
  try {
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme_preference: theme }),
    });
  } catch {
    // User may be signed out or offline; localStorage remains source of truth
  }
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ResolvedTheme>("light");
  const [mounted, setMounted] = useState(false);
  const [welcomeName, setWelcomeName] = useState<string | null>(null);

  const showWelcome = useCallback((name: string) => {
    const clean = name.trim();
    if (clean) {
      setWelcomeName(clean);
    }
  }, []);

  const dismissWelcome = useCallback(() => {
    setWelcomeName(null);
  }, []);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setThemeState(isDark ? "dark" : "light");
    setMounted(true);

    // Check for welcome flag queued before navigation
    try {
      const queuedName = window.sessionStorage.getItem(WELCOME_STORAGE_KEY);
      if (queuedName) {
        window.sessionStorage.removeItem(WELCOME_STORAGE_KEY);
        setWelcomeName(queuedName);
      }
    } catch {
      // Ignore sessionStorage errors
    }

    // Check for OAuth / magic-link callback ?welcome=1 flag
    const params = new URLSearchParams(window.location.search);
    if (params.get("welcome") === "1") {
      params.delete("welcome");
      const query = params.toString();
      const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
      window.history.replaceState({}, "", nextUrl);

      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        supabase.auth.getUser().then(async ({ data }) => {
          if (!data.user) return;
          let profileName: string | null = null;
          try {
            const { data: profile } = await supabase
              .from("profiles")
              .select("full_name")
              .eq("id", data.user.id)
              .maybeSingle();
            profileName = profile?.full_name ?? null;
          } catch {
            // Fall back to user metadata
          }
          setWelcomeName(resolveDisplayName(data.user, profileName));
        });
      }
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = (event: MediaQueryListEvent) => {
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (!stored) {
          const next: ResolvedTheme = event.matches ? "dark" : "light";
          setThemeState(next);
          applyThemeClass(next);
        }
      } catch {
        // Ignore storage errors
      }
    };

    mediaQuery.addEventListener("change", handleSystemChange);
    return () => mediaQuery.removeEventListener("change", handleSystemChange);
  }, []);

  const setTheme = useCallback((next: ResolvedTheme) => {
    setThemeState(next);
    applyThemeClass(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    void persistThemeToProfile(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next: ResolvedTheme = current === "dark" ? "light" : "dark";
      applyThemeClass(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      void persistThemeToProfile(next);
      return next;
    });
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <ThemeContext.Provider
        value={{ theme, mounted, setTheme, toggleTheme, showWelcome }}
      >
        <WelcomeBanner name={welcomeName} onDismiss={dismissWelcome} />
        {children}
      </ThemeContext.Provider>
    </MotionConfig>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within AppProviders");
  }
  return ctx;
}
