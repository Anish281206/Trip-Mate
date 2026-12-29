"use client";

import React, { useMemo, useState } from "react";
import { Compass } from "lucide-react";
import { SearchBar, type SearchFormValues } from "./SearchBar";
import { FilterPanel } from "./FilterPanel";
import { OfferCard } from "./OfferCard";
import { CompareTray } from "./CompareTray";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { formatCheckedAt } from "@/lib/utils";
import {
  DEFAULT_EXPLORE_FILTERS,
  destinationToComparable,
  flightToComparable,
  hotelToComparable,
  packageToComparable,
  type ComparableOffer,
  type ExploreFilters,
} from "./types";
import type { ExploreTab } from "@/lib/validation/explore";
import type {
  CacheMeta,
  CachedResult,
  DestinationIdea,
  EstimatedPackage,
  FlightOffer,
  HomepageFeaturedPayload,
  HotelOffer,
} from "@/types/travel";

interface ExploreClientProps {
  initialTab: ExploreTab;
  defaultOrigin: string;
  initialFeatured: CachedResult<HomepageFeaturedPayload>;
}

function defaultFutureDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function applyClientFilters(
  offers: ComparableOffer[],
  filters: ExploreFilters,
  tab: ExploreTab
): ComparableOffer[] {
  return offers.filter((item) => {
    // 1. Price
    if (
      filters.maxPrice !== null &&
      typeof item.price === "number" &&
      item.price > filters.maxPrice
    ) {
      return false;
    }

    // 2. Rating
    if (filters.minRating !== null) {
      if (typeof item.rating !== "number" || item.rating < filters.minRating) {
        return false;
      }
    }

    // 3. Duration
    if (filters.durationBucket !== "any" && typeof item.durationValue === "number") {
      if (tab === "flights") {
        // durationValue is minutes
        if (filters.durationBucket === "short" && item.durationValue >= 180)
          return false;
        if (
          filters.durationBucket === "medium" &&
          (item.durationValue < 180 || item.durationValue > 420)
        )
          return false;
        if (filters.durationBucket === "long" && item.durationValue <= 420)
          return false;
      } else {
        // durationValue is days/nights
        if (filters.durationBucket === "short" && item.durationValue > 3)
          return false;
        if (
          filters.durationBucket === "medium" &&
          (item.durationValue < 4 || item.durationValue > 6)
        )
          return false;
        if (filters.durationBucket === "long" && item.durationValue < 7)
          return false;
      }
    }

    // 4. Trip Type
    if (filters.tripType !== "all") {
      const joined = `${item.tripTypeLabel ?? ""} ${item.subtitle} ${item.badges.join(" ")}`.toLowerCase();
      if (filters.tripType === "nonstop" && !joined.includes("non-stop")) {
        return false;
      }
      if (filters.tripType === "round_trip" && !joined.includes("round trip")) {
        return false;
      }
      if (filters.tripType === "one_way" && !joined.includes("one-way")) {
        return false;
      }
      if (filters.tripType === "weekend" && !joined.includes("weekend")) {
        return false;
      }
      if (filters.tripType === "week" && !joined.includes("week")) {
        return false;
      }
      if (filters.tripType === "extended" && !joined.includes("extended")) {
        return false;
      }
      if (
        filters.tripType === "luxury" &&
        !joined.includes("4-star") &&
        !joined.includes("5-star") &&
        (item.rating ?? 0) < 4.3
      ) {
        return false;
      }
    }

    return true;
  });
}

export function ExploreClient({
  initialTab,
  defaultOrigin,
  initialFeatured,
}: ExploreClientProps) {
  const [activeTab, setActiveTab] = useState<ExploreTab>(initialTab);
  const [formValues, setFormValues] = useState<SearchFormValues>(() => ({
    origin: defaultOrigin,
    destination: "",
    startDate: defaultFutureDate(21),
    endDate: defaultFutureDate(24),
    adults: 2,
  }));

  // Seed initial browse results from the daily Supabase cache (0 extra API calls)
  const initialSeeds = useMemo(() => {
    if (!initialFeatured.ok) {
      return {
        destinations: [] as ComparableOffer[],
        hotels: [] as ComparableOffer[],
        flights: [] as ComparableOffer[],
        packages: [] as ComparableOffer[],
        meta: null as CacheMeta | null,
      };
    }

    const d = initialFeatured.data;
    const uniqueFlights = new Map<string, FlightOffer>();
    d.packages.forEach((p) => uniqueFlights.set(p.flight.id, p.flight));

    return {
      destinations: d.destinations.map((x) =>
        destinationToComparable(x, d.origin)
      ),
      hotels: d.hotels.map(hotelToComparable),
      flights: Array.from(uniqueFlights.values()).map(flightToComparable),
      packages: d.packages.map(packageToComparable),
      meta: initialFeatured.meta,
    };
  }, [initialFeatured]);

  const [resultsByTab, setResultsByTab] = useState<
    Record<ExploreTab, ComparableOffer[]>
  >({
    destinations: initialSeeds.destinations,
    hotels: initialSeeds.hotels,
    flights: initialSeeds.flights,
    packages: initialSeeds.packages,
  });

  const [metaByTab, setMetaByTab] = useState<
    Record<ExploreTab, CacheMeta | null>
  >({
    destinations: initialSeeds.meta,
    hotels: initialSeeds.meta,
    flights: initialSeeds.meta,
    packages: initialSeeds.meta,
  });

  const [filters, setFilters] = useState<ExploreFilters>(
    DEFAULT_EXPLORE_FILTERS
  );
  const [compareItems, setCompareItems] = useState<ComparableOffer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTabChange = (nextTab: ExploreTab) => {
    setActiveTab(nextTab);
    setError(null);
    setFilters(DEFAULT_EXPLORE_FILTERS);
    // Keep comparison scoped to a single category so columns match cleanly
    setCompareItems((prev) => prev.filter((i) => i.tab === nextTab));

    const url = new URL(window.location.href);
    url.searchParams.set("tab", nextTab);
    window.history.replaceState({}, "", url.toString());
  };

  const handleSearch = async () => {
    setError(null);
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("tab", activeTab);
      if (formValues.origin.trim()) params.set("origin", formValues.origin.trim());
      if (formValues.destination.trim()) {
        params.set("destination", formValues.destination.trim());
      }
      if (formValues.startDate) params.set("startDate", formValues.startDate);
      if (formValues.endDate) params.set("endDate", formValues.endDate);
      params.set("adults", String(formValues.adults));

      if (
        filters.tripType === "one_way" ||
        filters.tripType === "round_trip" ||
        filters.tripType === "weekend" ||
        filters.tripType === "week" ||
        filters.tripType === "extended"
      ) {
        params.set("tripType", filters.tripType);
      }
      if (filters.maxPrice) params.set("maxPrice", String(filters.maxPrice));
      if (filters.minRating) params.set("minRating", String(filters.minRating));

      const res = await fetch(`/api/explore/search?${params.toString()}`);
      const json = (await res.json()) as
        | {
            ok: true;
            tab: ExploreTab;
            items: unknown[];
            meta: CacheMeta;
          }
        | { ok: false; error: string };

      if (!res.ok || !json.ok) {
        throw new Error(
          "error" in json ? json.error : `Search failed (HTTP ${res.status})`
        );
      }

      const originLabel = (formValues.origin || defaultOrigin).toUpperCase();
      let mapped: ComparableOffer[] = [];

      if (activeTab === "destinations") {
        mapped = (json.items as DestinationIdea[]).map((d) =>
          destinationToComparable(d, originLabel)
        );
      } else if (activeTab === "hotels") {
        mapped = (json.items as HotelOffer[]).map(hotelToComparable);
      } else if (activeTab === "flights") {
        mapped = (json.items as FlightOffer[]).map(flightToComparable);
      } else {
        mapped = (json.items as EstimatedPackage[]).map(packageToComparable);
      }

      setResultsByTab((prev) => ({ ...prev, [activeTab]: mapped }));
      setMetaByTab((prev) => ({ ...prev, [activeTab]: json.meta }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Live search failed.");
    } finally {
      setLoading(false);
    }
  };

  const toggleCompare = (offer: ComparableOffer) => {
    setCompareItems((prev) => {
      const exists = prev.some((i) => i.id === offer.id);
      if (exists) return prev.filter((i) => i.id !== offer.id);
      const sameTab = prev.filter((i) => i.tab === offer.tab);
      if (sameTab.length >= 4) return sameTab;
      return [...sameTab, offer];
    });
  };

  const rawItems = resultsByTab[activeTab];
  const filteredItems = useMemo(
    () => applyClientFilters(rawItems, filters, activeTab),
    [rawItems, filters, activeTab]
  );
  const currentMeta = metaByTab[activeTab];

  return (
    <div className={compareItems.length > 0 ? "space-y-6 pb-20" : "space-y-6"}>
      {/* Page header */}
      <div className="space-y-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
          Explore &amp; Compare Live Travel Deals
        </h1>
        <p className="text-sm text-ink-secondary">
          Search real-time destinations, hotels, flights, and estimated packages
          in INR — then compare offers side-by-side across providers.
        </p>
      </div>

      <SearchBar
        activeTab={activeTab}
        values={formValues}
        loading={loading}
        onTabChange={handleTabChange}
        onValuesChange={(patch) =>
          setFormValues((prev) => ({ ...prev, ...patch }))
        }
        onSearch={() => void handleSearch()}
      />

      <FilterPanel
        activeTab={activeTab}
        filters={filters}
        totalCount={rawItems.length}
        visibleCount={filteredItems.length}
        onChange={setFilters}
      />

      {error ? <StatusBanner tone="error">{error}</StatusBanner> : null}

      {currentMeta?.isStale ? (
        <StatusBanner tone="warning" title="Showing last cached results">
          {currentMeta.staleReason ??
            `Prices last checked at ${formatCheckedAt(currentMeta.fetchedAt)}.`}
        </StatusBanner>
      ) : currentMeta ? (
        <p className="text-xs text-ink-muted">
          Live cached data · Last checked {formatCheckedAt(currentMeta.fetchedAt)}{" "}
          · Select up to 4 cards to compare side-by-side.
        </p>
      ) : null}

      {filteredItems.length === 0 ? (
        <div className="glass-surface rounded-3xl px-6 py-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#007BA7]/15 text-brand-accent">
            <Compass className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-ink-primary">
            {rawItems.length > 0
              ? "No offers match your current filters"
              : "Search above to fetch live offers"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-ink-secondary">
            {rawItems.length > 0
              ? "Try raising your max price, lowering the rating threshold, or resetting filters."
              : activeTab === "flights" || activeTab === "packages"
                ? "Enter a destination city or IATA code (like Goa, Dubai, Bali, DEL, or BKK) and click Search live."
                : "Enter a destination above and click Search live to fetch real-time prices from SerpApi."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((offer) => {
            const selected = compareItems.some((i) => i.id === offer.id);
            return (
              <OfferCard
                key={offer.id}
                offer={offer}
                selectedForCompare={selected}
                compareDisabled={compareItems.length >= 4}
                isStale={currentMeta?.isStale}
                onToggleCompare={toggleCompare}
              />
            );
          })}
        </div>
      )}

      <CompareTray
        items={compareItems}
        onRemove={(id) =>
          setCompareItems((prev) => prev.filter((i) => i.id !== id))
        }
        onClear={() => setCompareItems([])}
      />
    </div>
  );
}
