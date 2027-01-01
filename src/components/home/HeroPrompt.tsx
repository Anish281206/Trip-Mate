"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";

const STARTER_CHIPS = [
  {
    label: "Goa · 4 days · ₹25k",
    prompt: "Plan a 4-day Goa trip under ₹25,000 from Mumbai",
  },
  {
    label: "Weekend from BOM",
    prompt: "Suggest a 3-day weekend getaway from BOM for 2 travellers",
  },
  {
    label: "Thailand · 6 days",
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
    <section className="glass-surface relative overflow-hidden rounded-2xl px-6 py-10 sm:px-10 sm:py-14">
      {showBackdrop ? (
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={backdropImageUrl}
            alt=""
            onError={() => setBgFailed(true)}
            className="h-full w-full object-cover opacity-14 dark:opacity-16"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#f5f7fa]/92 via-[#f5f7fa]/86 to-[#f5f7fa]/75 dark:from-[#0b0d14]/92 dark:via-[#0b0d14]/86 dark:to-[#0b0d14]/75" />
        </div>
      ) : null}

      <div className="relative max-w-2xl space-y-6">
        <div className="space-y-3">
          <p className="font-mono text-xs text-ink-muted tabular-nums">
            {origin} · {currency}
            {showBackdrop && backdropDestination
              ? ` · Featured ${backdropDestination}`
              : ""}
          </p>

          <h1 className="text-3xl font-medium tracking-[-0.025em] text-ink-primary sm:text-5xl sm:leading-[1.08]">
            Trips built on{" "}
            <span className="text-brand-accent">real fares</span>, not guesses
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
            Describe where or how you want to travel. Tripmate checks live
            flights, hotels, and local spots before writing your day-by-day
            plan.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="glass-surface-strong flex flex-col gap-2 rounded-2xl p-2 transition-[border-color] duration-150 focus-within:border-[#007BA7]/60 sm:flex-row sm:items-center"
        >
          <label htmlFor="hero-trip-prompt" className="sr-only">
            Describe the trip you want to plan
          </label>
          <input
            id="hero-trip-prompt"
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="5 days in Bali under ₹60,000 from Mumbai"
            style={{ outline: "none", boxShadow: "none" }}
            className="bare-input h-10 flex-1 rounded-lg border-0 bg-transparent px-3 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none sm:text-[15px]"
          />
          <GlassButton type="submit" size="md" className="w-full sm:w-auto">
            Start planning
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </GlassButton>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {STARTER_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => submitPrompt(chip.prompt)}
              className="glass-surface-subtle glass-interactive cursor-pointer rounded-lg px-3 py-1.5 font-mono text-xs text-ink-secondary hover:text-ink-primary"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
