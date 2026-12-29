"use client";

import React from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  ExternalLink,
  Plane,
  Scale,
  Sparkles,
  Star,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PriceBadge } from "@/components/ui/PriceBadge";
import { cn } from "@/lib/utils";
import type { ComparableOffer } from "./types";

interface OfferCardProps {
  offer: ComparableOffer;
  selectedForCompare: boolean;
  compareDisabled: boolean;
  isStale?: boolean;
  onToggleCompare: (offer: ComparableOffer) => void;
}

export function OfferCard({
  offer,
  selectedForCompare,
  compareDisabled,
  isStale = false,
  onToggleCompare,
}: OfferCardProps) {
  const isFlight = offer.tab === "flights";

  return (
    <GlassCard
      interactive
      className={cn(
        "flex flex-col gap-3.5 overflow-hidden p-4 transition-all",
        selectedForCompare && "ring-2 ring-[#007BA7] dark:ring-[#56CCF2]"
      )}
    >
      {/* Visual header */}
      {isFlight ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#007BA7]/10 px-3.5 py-3 dark:bg-white/6">
          <div className="flex items-center gap-2.5">
            {offer.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={offer.imageUrl}
                alt={offer.title}
                className="h-8 w-8 rounded-lg bg-white object-contain p-1"
                loading="lazy"
              />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#007BA7] text-white">
                <Plane className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
            <div>
              <h3 className="text-sm font-bold text-ink-primary">
                {offer.title}
              </h3>
              <p className="text-xs text-ink-secondary">{offer.subtitle}</p>
            </div>
          </div>
          {offer.durationLabel ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2.5 py-1 text-[11px] font-semibold text-ink-primary dark:bg-white/10">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {offer.durationLabel}
            </span>
          ) : null}
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-2xl">
          {offer.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={offer.imageUrl}
              alt={offer.title}
              className="h-44 w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-44 w-full items-center justify-center bg-gradient-to-br from-[#007BA7]/25 via-sky-300/20 to-[#007BA7]/10 text-xs font-bold tracking-wider text-brand-accent uppercase">
              {offer.title}
            </div>
          )}

          {typeof offer.rating === "number" ? (
            <span className="glass-surface-strong absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold text-ink-primary">
              <Star
                className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                aria-hidden="true"
              />
              {offer.rating.toFixed(1)}
            </span>
          ) : null}
        </div>
      )}

      {/* Package non-bookable disclaimer */}
      {offer.isEstimatePackage ? (
        <span className="inline-flex w-fit items-center rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
          Estimated total — not a bookable package
        </span>
      ) : null}

      {/* Title & metadata (for non-flight cards) */}
      {!isFlight ? (
        <div>
          <h3 className="line-clamp-1 text-base font-bold text-ink-primary">
            {offer.title}
          </h3>
          <p className="line-clamp-1 text-xs text-ink-secondary">
            {offer.subtitle}
            {typeof offer.reviews === "number"
              ? ` · ${offer.reviews.toLocaleString("en-IN")} reviews`
              : ""}
          </p>
        </div>
      ) : null}

      {/* Badges */}
      {offer.badges.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {offer.badges.map((b) => (
            <span
              key={b}
              className="rounded-full bg-[#007BA7]/10 px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary dark:bg-white/8"
            >
              {b}
            </span>
          ))}
        </div>
      ) : null}

      {/* Highlights / Grounded AI Itinerary lines */}
      {offer.highlights.length > 0 ? (
        <ul className="space-y-1 text-xs text-ink-secondary">
          {offer.highlights.slice(0, 4).map((line) => (
            <li key={line} className="line-clamp-1">
              • {line}
            </li>
          ))}
        </ul>
      ) : null}

      {/* Price, source & checked timestamp */}
      <div className="mt-auto space-y-3 border-t border-[#007BA7]/12 pt-3 dark:border-white/10">
        <PriceBadge
          amount={offer.price}
          currency={offer.currency}
          suffix={offer.priceSuffix}
          source={offer.source}
          checkedAt={offer.checkedAt}
          isStale={isStale}
        />

        {/* Primary booking link(s) */}
        <div className="flex flex-wrap gap-2">
          {offer.bookingActions.map((act) => (
            <a
              key={act.label + act.url}
              href={act.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#007BA7] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#006388]"
            >
              <span className="truncate">{act.label}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          ))}
        </div>

        {/* Compare + Plan with AI row */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleCompare(offer)}
            disabled={!selectedForCompare && compareDisabled}
            aria-pressed={selectedForCompare}
            className={cn(
              "inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors disabled:opacity-45",
              selectedForCompare
                ? "bg-[#007BA7]/20 text-brand-accent ring-1 ring-[#007BA7]/50 dark:bg-[#007BA7]/35"
                : "glass-surface-subtle text-ink-secondary hover:text-ink-primary"
            )}
          >
            {selectedForCompare ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                In comparison
              </>
            ) : (
              <>
                <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                Compare
              </>
            )}
          </button>

          <Link
            href={`/planner?prompt=${encodeURIComponent(offer.plannerPrompt)}`}
            className="glass-surface-subtle inline-flex h-8 items-center justify-center gap-1 rounded-full px-3 text-xs font-semibold text-ink-primary hover:bg-white/80 dark:hover:bg-white/12"
          >
            <Sparkles className="h-3 w-3 text-brand-accent" aria-hidden="true" />
            Plan AI
          </Link>
        </div>
      </div>
    </GlassCard>
  );
}
