"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";

const STARTER_PROMPTS = [
  "4 days in Goa under ₹25,000 from Mumbai",
  "Weekend getaway from BOM for 2 travellers",
  "6-day Thailand beach & food itinerary in INR",
  "Family hill station trip from Mumbai next month",
];

export function HeroPrompt({ origin, currency }: { origin: string; currency: string }) {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");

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

  return (
    <section className="glass-surface relative overflow-hidden rounded-[2rem] px-5 py-10 sm:px-10 sm:py-14">
      <div
        className="pointer-events-none absolute -top-28 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#007BA7]/25 blur-3xl dark:bg-[#38bdf8]/20"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 right-8 h-56 w-56 rounded-full bg-sky-300/30 blur-3xl dark:bg-[#0c4a6e]/40"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-3xl space-y-6 text-center">
        <div className="glass-surface-subtle mx-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide text-brand-accent uppercase">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Live Travel Data · {origin} · {currency}
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-ink-primary sm:text-5xl">
          Where will <span className="text-brand-accent">Tripmate</span> take
          you next?
        </h1>

        <p className="mx-auto max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
          Describe your dream trip and our AI planner will fetch live flights,
          hotels, attractions, and photos — building a day-by-day itinerary with
          real prices in {currency}.
        </p>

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
            placeholder="e.g. 5 days in Bali under ₹60,000 from Mumbai in April"
            style={{ outline: "none", boxShadow: "none" }}
            className="bare-input h-12 flex-1 rounded-full border-0 bg-transparent px-4 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none sm:text-base"
          />
          <GlassButton type="submit" size="lg" className="w-full sm:w-auto">
            Plan with AI
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </GlassButton>
        </form>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {STARTER_PROMPTS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => submitPrompt(chip)}
              className="glass-surface-subtle glass-interactive cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
