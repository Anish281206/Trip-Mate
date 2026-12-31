"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Plane,
  Scale,
  Star,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PriceBadge } from "@/components/ui/PriceBadge";
import { SafeImage } from "@/components/ui/SafeImage";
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
        "group flex flex-col gap-3 overflow-hidden p-4 transition-all",
        selectedForCompare && "ring-2 ring-[#007BA7] dark:ring-[#56CCF2]"
      )}
    >
      {/* Visual header */}
      {isFlight ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#007BA7]/8 px-3.5 py-3 dark:bg-white/6">
          <div className="flex min-w-0 items-center gap-2.5">
            {offer.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={offer.imageUrl}
                alt={offer.title}
                className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-1"
                loading="lazy"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#007BA7] text-white">
                <Plane className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-ink-primary">
                {offer.title}
              </h3>
              <p className="truncate text-xs text-ink-secondary tabular-nums">
                {offer.subtitle}
              </p>
            </div>
          </div>
          {offer.durationLabel ? (
            <span className="shrink-0 text-xs font-semibold text-ink-secondary tabular-nums">
              {offer.durationLabel}
            </span>
          ) : null}
        </div>
      ) : (
        <div className="relative h-44 overflow-hidden rounded-2xl">
          <SafeImage
            src={offer.imageUrl}
            alt={offer.title}
            fallbackLabel={offer.title}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />

          {typeof offer.rating === "number" ? (
            <span className="glass-surface-strong absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold text-ink-primary tabular-nums">
              <Star
                className="h-3 w-3 fill-amber-400 text-amber-400"
                aria-hidden="true"
              />
              {offer.rating.toFixed(1)}
            </span>
          ) : null}
        </div>
      )}

      {/* Title & quiet metadata */}
      {!isFlight ? (
        <div>
          <h3 className="line-clamp-1 text-base font-bold tracking-[-0.01em] text-ink-primary">
            {offer.title}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-xs text-ink-secondary tabular-nums">
            {offer.subtitle}
            {typeof offer.reviews === "number"
              ? ` · ${offer.reviews.toLocaleString("en-IN")} reviews`
              : ""}
          </p>
        </div>
      ) : null}

      {offer.isEstimatePackage ? (
        <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
          Estimated total — not a bookable package
        </p>
      ) : null}

      {/* Dot-separated attributes instead of pill soup */}
      {offer.badges.length > 0 ? (
        <p className="truncate text-xs text-ink-muted">
          {offer.badges.slice(0, 3).join(" · ")}
        </p>
      ) : null}

      {/* Highlights / Grounded AI Itinerary lines */}
      {offer.highlights.length > 0 ? (
        <ul className="space-y-1 text-xs text-ink-secondary tabular-nums">
          {offer.highlights.slice(0, 3).map((line) => (
            <li key={line} className="line-clamp-1">
              {line}
            </li>
          ))}
        </ul>
      ) : null}

      {/* Price, source & quiet actions */}
      <div className="mt-auto space-y-3 border-t border-[#007BA7]/10 pt-3 dark:border-white/8">
        <PriceBadge
          amount={offer.price}
          currency={offer.currency}
          suffix={offer.priceSuffix}
          source={offer.source}
          checkedAt={offer.checkedAt}
          isStale={isStale}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-3 text-xs font-semibold">
            <button
              type="button"
              onClick={() => onToggleCompare(offer)}
              disabled={!selectedForCompare && compareDisabled}
              aria-pressed={selectedForCompare}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 transition-colors disabled:opacity-40",
                selectedForCompare
                  ? "text-brand-accent"
                  : "text-ink-secondary hover:text-ink-primary"
              )}
            >
              {selectedForCompare ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Comparing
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
              className="text-ink-secondary hover:text-ink-primary"
            >
              Plan itinerary
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {offer.bookingActions.map((act, idx) => (
              <a
                key={act.label + act.url}
                href={act.url}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "inline-flex h-8 items-center justify-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors",
                  idx === 0
                    ? "bg-[#007BA7] text-white hover:bg-[#006388]"
                    : "glass-surface-subtle text-ink-primary hover:bg-white/80 dark:hover:bg-white/12"
                )}
              >
                <span className="max-w-[130px] truncate">{act.label}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
