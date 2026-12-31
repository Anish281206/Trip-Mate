"use client";

import React from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import type { ExploreTab } from "@/lib/validation/explore";
import { DEFAULT_EXPLORE_FILTERS, type ExploreFilters } from "./types";

interface FilterPanelProps {
  activeTab: ExploreTab;
  filters: ExploreFilters;
  totalCount: number;
  visibleCount: number;
  onChange: (next: ExploreFilters) => void;
}

const PRICE_OPTIONS = [
  { label: "Any price", value: "" },
  { label: "Up to ₹5,000", value: "5000" },
  { label: "Up to ₹15,000", value: "15000" },
  { label: "Up to ₹30,000", value: "30000" },
  { label: "Up to ₹60,000", value: "60000" },
  { label: "Up to ₹1,00,000", value: "100000" },
];

const RATING_OPTIONS = [
  { label: "Any rating", value: "" },
  { label: "3.5+ rating", value: "3.5" },
  { label: "4.0+ rating", value: "4" },
  { label: "4.5+ rating", value: "4.5" },
];

export function FilterPanel({
  activeTab,
  filters,
  totalCount,
  visibleCount,
  onChange,
}: FilterPanelProps) {
  const hasActiveFilters =
    filters.maxPrice !== null ||
    filters.minRating !== null ||
    filters.durationBucket !== "any" ||
    filters.tripType !== "all";

  const durationOptions =
    activeTab === "flights"
      ? [
          { label: "Any flight time", value: "any" },
          { label: "Short (< 3h)", value: "short" },
          { label: "Medium (3h – 7h)", value: "medium" },
          { label: "Long (7h+)", value: "long" },
        ]
      : [
          { label: "Any duration", value: "any" },
          { label: "1 – 3 days", value: "short" },
          { label: "4 – 6 days", value: "medium" },
          { label: "7+ days", value: "long" },
        ];

  const tripTypeOptions =
    activeTab === "flights"
      ? [
          { label: "All flight types", value: "all" },
          { label: "Non-stop only", value: "nonstop" },
          { label: "Round trip", value: "round_trip" },
          { label: "One-way", value: "one_way" },
        ]
      : activeTab === "hotels"
        ? [
            { label: "All property tiers", value: "all" },
            { label: "4–5 Star Luxury", value: "luxury" },
          ]
        : [
            { label: "All trip types", value: "all" },
            { label: "Weekend getaway", value: "weekend" },
            { label: "Week getaway", value: "week" },
            { label: "Extended trip", value: "extended" },
          ];

  return (
    <section
      aria-label="Filter results"
      className="glass-surface-subtle space-y-3 rounded-3xl p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-ink-primary uppercase">
          <SlidersHorizontal
            className="h-3.5 w-3.5 text-brand-accent"
            aria-hidden="true"
          />
          <span>Filters</span>
          <span className="rounded-full bg-[#007BA7]/12 px-2 py-0.5 text-[11px] font-semibold text-brand-accent normal-case dark:bg-white/10">
            Showing {visibleCount} of {totalCount}
          </span>
        </div>

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={() => onChange(DEFAULT_EXPLORE_FILTERS)}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-brand-accent hover:underline"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset filters
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Price */}
        <div>
          <label
            htmlFor="filter-price"
            className="mb-1 block text-[11px] font-semibold text-ink-muted"
          >
            Max Price (INR)
          </label>
          <select
            id="filter-price"
            value={filters.maxPrice ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                maxPrice: e.target.value ? Number(e.target.value) : null,
              })
            }
            className="glass-input h-10 w-full rounded-xl px-3 text-xs font-medium"
          >
            {PRICE_OPTIONS.map((o) => (
              <option key={o.label} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {/* Rating */}
        <div>
          <label
            htmlFor="filter-rating"
            className="mb-1 block text-[11px] font-semibold text-ink-muted"
          >
            Minimum Rating
          </label>
          <select
            id="filter-rating"
            value={filters.minRating ?? ""}
            disabled={activeTab === "flights" || activeTab === "destinations"}
            onChange={(e) =>
              onChange({
                ...filters,
                minRating: e.target.value ? Number(e.target.value) : null,
              })
            }
            className="glass-input h-10 w-full rounded-xl px-3 text-xs font-medium disabled:opacity-50"
          >
            {RATING_OPTIONS.map((o) => (
              <option key={o.label} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {/* Duration */}
        <div>
          <label
            htmlFor="filter-duration"
            className="mb-1 block text-[11px] font-semibold text-ink-muted"
          >
            Duration
          </label>
          <select
            id="filter-duration"
            value={filters.durationBucket}
            onChange={(e) =>
              onChange({
                ...filters,
                durationBucket: e.target.value as ExploreFilters["durationBucket"],
              })
            }
            className="glass-input h-10 w-full rounded-xl px-3 text-xs font-medium"
          >
            {durationOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {/* Trip Type */}
        <div>
          <label
            htmlFor="filter-trip-type"
            className="mb-1 block text-[11px] font-semibold text-ink-muted"
          >
            Trip Type
          </label>
          <select
            id="filter-trip-type"
            value={filters.tripType}
            onChange={(e) =>
              onChange({
                ...filters,
                tripType: e.target.value as ExploreFilters["tripType"],
              })
            }
            className="glass-input h-10 w-full rounded-xl px-3 text-xs font-medium"
          >
            {tripTypeOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
