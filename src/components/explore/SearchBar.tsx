"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Building2,
  Compass,
  Layers,
  Loader2,
  Plane,
  Search,
} from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";
import { cn } from "@/lib/utils";
import type { ExploreTab } from "@/lib/validation/explore";

const TAB_ITEMS: Array<{
  id: ExploreTab;
  label: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: "destinations", label: "Destinations", Icon: Compass },
  { id: "hotels", label: "Hotels", Icon: Building2 },
  { id: "flights", label: "Flights", Icon: Plane },
  { id: "packages", label: "Packages", Icon: Layers },
];

export interface SearchFormValues {
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  adults: number;
}

interface SearchBarProps {
  activeTab: ExploreTab;
  values: SearchFormValues;
  loading: boolean;
  onTabChange: (tab: ExploreTab) => void;
  onValuesChange: (patch: Partial<SearchFormValues>) => void;
  onSearch: () => void;
}

export function SearchBar({
  activeTab,
  values,
  loading,
  onTabChange,
  onValuesChange,
  onSearch,
}: SearchBarProps) {
  const prefersReducedMotion = useReducedMotion();
  const showOrigin = activeTab !== "hotels";
  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="glass-surface space-y-4 rounded-2xl p-4 sm:p-5">
      {/* Category tabs */}
      <div
        role="tablist"
        aria-label="Explore category"
        className="glass-surface-subtle grid grid-cols-2 gap-1 rounded-xl p-1 sm:grid-cols-4"
      >
        {TAB_ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(id)}
              className={cn(
                "relative isolate z-10 flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 text-xs font-medium transition-colors duration-150 sm:text-sm",
                active
                  ? "text-white"
                  : "text-ink-secondary hover:text-ink-primary"
              )}
            >
              {active ? (
                <motion.span
                  layoutId="explore-tab-pill"
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.22,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute inset-0 z-0 rounded-lg bg-[#007BA7] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
                  aria-hidden="true"
                />
              ) : null}
              <Icon className="relative z-10 h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Search form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSearch();
        }}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12"
      >
        {showOrigin ? (
          <div className="lg:col-span-2">
            <label
              htmlFor="explore-origin"
              className="mb-1.5 block text-xs font-medium text-ink-secondary"
            >
              From (IATA)
            </label>
            <input
              id="explore-origin"
              type="text"
              value={values.origin}
              onChange={(e) =>
                onValuesChange({ origin: e.target.value.toUpperCase() })
              }
              placeholder="BOM"
              maxLength={20}
              className="glass-input h-10 w-full rounded-[10px] px-3 font-mono text-sm font-medium uppercase"
            />
          </div>
        ) : null}

        <div className={showOrigin ? "lg:col-span-3" : "lg:col-span-5"}>
          <label
            htmlFor="explore-destination"
            className="mb-1.5 block text-xs font-medium text-ink-secondary"
          >
            {activeTab === "destinations"
              ? "Destination (optional)"
              : activeTab === "flights"
                ? "To (city or IATA)"
                : "Destination city"}
          </label>
          <input
            id="explore-destination"
            type="text"
            value={values.destination}
            onChange={(e) => onValuesChange({ destination: e.target.value })}
            placeholder={
              activeTab === "destinations"
                ? "All destinations from BOM"
                : activeTab === "flights"
                  ? "Goa or GOI, Dubai or DXB"
                  : "Goa, Jaipur, Bali, Dubai"
            }
            className="glass-input h-10 w-full rounded-[10px] px-3 text-sm"
          />
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="explore-start-date"
            className="mb-1.5 block text-xs font-medium text-ink-secondary"
          >
            {activeTab === "hotels" ? "Check-in" : "Departure"}
          </label>
          <input
            id="explore-start-date"
            type="date"
            min={todayIso}
            value={values.startDate}
            onChange={(e) => onValuesChange({ startDate: e.target.value })}
            className="glass-input h-10 w-full min-w-0 rounded-[10px] px-3 font-mono text-xs sm:text-sm"
          />
        </div>

        <div className="lg:col-span-2">
          <label
            htmlFor="explore-end-date"
            className="mb-1.5 block text-xs font-medium text-ink-secondary"
          >
            {activeTab === "hotels" ? "Check-out" : "Return"}
          </label>
          <input
            id="explore-end-date"
            type="date"
            min={values.startDate || todayIso}
            value={values.endDate}
            onChange={(e) => onValuesChange({ endDate: e.target.value })}
            className="glass-input h-10 w-full min-w-0 rounded-[10px] px-3 font-mono text-xs sm:text-sm"
          />
        </div>

        <div className="lg:col-span-1">
          <label
            htmlFor="explore-adults"
            className="mb-1.5 block text-xs font-medium text-ink-secondary"
          >
            Guests
          </label>
          <input
            id="explore-adults"
            type="number"
            min={1}
            max={9}
            value={values.adults}
            onChange={(e) =>
              onValuesChange({
                adults: Math.max(1, Math.min(9, Number(e.target.value) || 1)),
              })
            }
            className="glass-input h-10 w-full rounded-[10px] px-3 text-center font-mono text-sm"
          />
        </div>

        <div className="flex items-end sm:col-span-2 lg:col-span-2">
          <GlassButton
            type="submit"
            disabled={loading}
            className="h-10 w-full"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} aria-hidden="true" />
                Searching
              </>
            ) : (
              <>
                <Search className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                Search live
              </>
            )}
          </GlassButton>
        </div>
      </form>
    </div>
  );
}
