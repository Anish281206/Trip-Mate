"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";

const STARTER_CHIPS = [
  {
    label: "Goa · 4 days under ₹25k",
    prompt: "Plan a 4-day Goa trip under ₹25,000 from Mumbai",
  },
  {
    label: "Weekend from BOM",
    prompt: "Suggest a 3-day weekend getaway from BOM for 2 travellers",
  },
  {
    label: "Thailand beaches & food",
    prompt: "6-day Thailand beach and street food itinerary from Mumbai in INR",
  },
  {
    label: "Kerala backwaters",
    prompt: "5-day Kerala backwaters and Munnar itinerary from Mumbai",
  },
];

interface HeroPromptProps {
  origin: string;
  currency: string;
  backdropImageUrl?: string;
  backdropDestination?: string;
}

export function HeroPrompt({
  origin,
  currency,
  backdropImageUrl,
  backdropDestination,
}: HeroPromptProps) {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [bgFailed, setBgFailed] = useState(false);

  const submitPrompt = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      router.push("/planner");
      return;
    }
    router.push(`/planner?prompt=${encodeURIComponent(trimmed)}`);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    submitPrompt(prompt);
  };

  const showBackdrop = Boolean(backdropImageUrl && !bgFailed);

  return (
    <section className="glass-surface relative overflow-hidden rounded-[2rem] px-5 py-10 sm:px-11 sm:py-14">
      {/* Softly blended real cached destination photo when available */}
      {showBackdrop ? (
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={backdropImageUrl}
            alt=""
            onError={() => setBgFailed(true)}
            className="h-full w-full scale-105 object-cover opacity-18 blur-[2px] dark:opacity-22"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#eef6fa]/75 via-[#eef6fa]/88 to-[#eef6fa]/96 dark:from-[#04101a]/75 dark:via-[#04101a]/88 dark:to-[#04101a]/96" />
        </div>
      ) : null}

      <div className="relative mx-auto max-w-2xl space-y-6">
        <div className="space-y-3 text-left sm:text-center">
          <p className="text-xs font-semibold tracking-wide text-ink-muted">
            Departing {origin} · Live fares in {currency}
            {showBackdrop && backdropDestination
              ? ` · Featured: ${backdropDestination}`
              : ""}
          </p>

          <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-ink-primary sm:text-5xl sm:leading-[1.1]">
            Trips built on{" "}
            <span className="text-brand-accent">real fares</span>, not guesses.
          </h1>

          <p className="mx-auto max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
            Tell Tripmate where or how you want to travel. We check live flights,
            hotels, and local spots before writing your day-by-day plan.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="glass-surface-strong mx-auto flex max-w-2xl flex-col gap-2 rounded-3xl p-2 transition-shadow focus-within:border-[#007BA7]/45 sm:flex-row sm:items-center sm:rounded-full"
        >
          <label htmlFor="hero-trip-prompt" className="sr-only">
            Describe the trip you want to plan
          </label>
          <input
            id="hero-trip-prompt"
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="5 days in Bali under ₹60,000 from Mumbai in April..."
            style={{ outline: "none", boxShadow: "none" }}
            className="bare-input h-11 flex-1 rounded-full border-0 bg-transparent px-4 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none sm:h-12 sm:text-[15px]"
          />
          <GlassButton type="submit" size="md" className="w-full sm:h-11 sm:w-auto">
            Start planning
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </GlassButton>
        </form>

        <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-center">
          {STARTER_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => submitPrompt(chip.prompt)}
              className="glass-surface-subtle glass-interactive cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
