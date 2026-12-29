import React from "react";
import Link from "next/link";
import {
  Building2,
  CalendarDays,
  Compass,
  ExternalLink,
  Plane,
  Star,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PriceBadge } from "@/components/ui/PriceBadge";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { formatCheckedAt, formatCurrency } from "@/lib/utils";
import type { CachedResult, HomepageFeaturedPayload } from "@/types/travel";

interface FeaturedSectionProps {
  result: CachedResult<HomepageFeaturedPayload>;
  origin: string;
  currency: string;
}

function ImagePlaceholder({ label }: { label: string }) {
  return (
    <div className="flex h-44 w-full items-center justify-center rounded-2xl bg-gradient-to-br from-[#007BA7]/25 via-sky-300/20 to-[#007BA7]/10 text-brand-accent dark:from-[#007BA7]/35 dark:via-[#0c4a6e]/30 dark:to-[#04101a]">
      <span className="text-xs font-semibold uppercase tracking-wider opacity-80">
        {label}
      </span>
    </div>
  );
}

export function FeaturedSection({
  result,
  origin,
  currency,
}: FeaturedSectionProps) {
  if (!result.ok) {
    return (
      <section className="space-y-4" aria-labelledby="live-cache-status">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="live-cache-status"
            className="text-xl font-bold tracking-tight text-ink-primary"
          >
            Recommended from {origin}
          </h2>
          <Link
            href="/explore"
            className="text-sm font-semibold text-brand-accent hover:underline"
          >
            Search live →
          </Link>
        </div>

        <StatusBanner tone="warning" title="Daily homepage cache not populated yet">
          <p>{result.error}</p>
          <p className="mt-2 text-xs opacity-90">
            To keep API quota low and avoid mock data, the homepage reads only
            from the daily Supabase cache. Once you add{" "}
            <code className="rounded bg-black/10 px-1.5 py-0.5 dark:bg-white/10">
              SUPABASE_SERVICE_ROLE_KEY
            </code>{" "}
            to <code>.env.local</code>, trigger{" "}
            <code className="rounded bg-black/10 px-1.5 py-0.5 dark:bg-white/10">
              POST /api/cron/refresh-home
            </code>{" "}
            with your <code>CRON_SECRET</code> header to load live {origin} /{" "}
            {currency} destinations, hotels, and estimated packages.
          </p>
        </StatusBanner>
      </section>
    );
  }

  const { data, meta } = result;

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Cache freshness / stale notice */}
      {meta.isStale ? (
        <StatusBanner tone="warning" title="Showing last cached daily recommendations">
          {meta.staleReason ??
            `Prices last checked at ${formatCheckedAt(meta.fetchedAt)}.`}
        </StatusBanner>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span>
            Live recommendations from <strong className="text-ink-primary">{data.origin}</strong> in{" "}
            <strong className="text-ink-primary">{data.currency}</strong> ·
            Refreshed once daily
          </span>
          <span>Last checked: {formatCheckedAt(meta.fetchedAt)}</span>
        </div>
      )}

      {data.warnings.length > 0 ? (
        <StatusBanner tone="info" title="Partial live results">
          <ul className="list-inside list-disc space-y-0.5 text-xs">
            {data.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </StatusBanner>
      ) : null}

      {/* 1. Recommended Destinations */}
      <section aria-labelledby="destinations-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#007BA7]/15 text-brand-accent">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2
              id="destinations-heading"
              className="text-xl font-bold tracking-tight text-ink-primary sm:text-2xl"
            >
              Recommended Destinations
            </h2>
          </div>
          <Link
            href="/explore?tab=destinations"
            className="text-sm font-semibold text-brand-accent hover:underline"
          >
            View all →
          </Link>
        </div>

        {data.destinations.length === 0 ? (
          <StatusBanner tone="info">
            No destination results were returned in the last refresh.
          </StatusBanner>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.destinations.map((dest) => (
              <GlassCard
                key={dest.id}
                interactive
                className="flex flex-col gap-4 overflow-hidden p-3.5"
              >
                <div className="relative overflow-hidden rounded-2xl">
                  {dest.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={dest.imageUrl}
                      alt={dest.name}
                      className="h-44 w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <ImagePlaceholder label={dest.airportCode ?? dest.name} />
                  )}
                  {dest.tripType ? (
                    <span className="glass-surface-strong absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold text-ink-primary">
                      {dest.tripType}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col gap-3 px-1 pb-1">
                  <div>
                    <h3 className="text-lg font-bold text-ink-primary">
                      {dest.name}
                      {dest.country ? (
                        <span className="ml-1.5 text-sm font-medium text-ink-muted">
                          {dest.country}
                        </span>
                      ) : null}
                    </h3>
                    {dest.startDate ? (
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        {dest.startDate}
                        {dest.endDate ? ` → ${dest.endDate}` : ""}
                        {dest.durationDays ? ` (${dest.durationDays}d)` : ""}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-auto space-y-3 border-t border-[#007BA7]/12 pt-3 dark:border-white/10">
                    <PriceBadge
                      amount={dest.flightPrice}
                      currency={dest.currency}
                      suffix={dest.flightPrice ? `from ${data.origin}` : undefined}
                      source={dest.bookingSource}
                      checkedAt={dest.priceCheckedAt}
                      isStale={meta.isStale}
                    />
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/planner?prompt=${encodeURIComponent(
                          `Plan a trip from ${data.origin} to ${dest.name}${
                            dest.startDate ? ` starting ${dest.startDate}` : ""
                          }`
                        )}`}
                        className="inline-flex h-9 flex-1 items-center justify-center rounded-full bg-[#007BA7] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#006388]"
                      >
                        Plan trip
                      </Link>
                      <a
                        href={dest.bookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="glass-surface-subtle inline-flex h-9 items-center justify-center gap-1 rounded-full px-3 text-xs font-semibold text-ink-primary hover:bg-white/80 dark:hover:bg-white/12"
                      >
                        Explore
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </section>

      {/* 2. Estimated Travel Packages */}
      {data.packages.length > 0 ? (
        <section aria-labelledby="packages-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#007BA7]/15 text-brand-accent">
                <Plane className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="packages-heading"
                  className="text-xl font-bold tracking-tight text-ink-primary sm:text-2xl"
                >
                  Estimated Travel Packages
                </h2>
                <p className="text-xs text-ink-muted">
                  Combined live flight + hotel quotes — not bookable as a single
                  package
                </p>
              </div>
            </div>
            <Link
              href="/explore?tab=packages"
              className="text-sm font-semibold text-brand-accent hover:underline"
            >
              Compare →
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {data.packages.map((pkg) => (
              <GlassCard
                key={pkg.id}
                interactive
                className="flex flex-col gap-4 p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="shrink-0 overflow-hidden rounded-2xl sm:w-40">
                    {pkg.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pkg.imageUrl}
                        alt={pkg.destination}
                        className="h-36 w-full object-cover sm:h-full"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-36 w-full items-center justify-center bg-[#007BA7]/15 text-xs font-bold text-brand-accent sm:h-full">
                        {pkg.destination}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col gap-2.5">
                    <span className="inline-flex w-fit items-center rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                      {pkg.estimateLabel}
                    </span>

                    <h3 className="text-lg font-bold text-ink-primary">
                      {pkg.title}
                    </h3>

                    <div className="space-y-1 text-xs text-ink-secondary">
                      <p>
                        <strong className="text-ink-primary">Flight:</strong>{" "}
                        {pkg.flight.airline} ({pkg.origin} →{" "}
                        {pkg.flight.destination}) ·{" "}
                        {formatCurrency(pkg.flight.price, pkg.currency)}
                      </p>
                      <p>
                        <strong className="text-ink-primary">Hotel:</strong>{" "}
                        {pkg.hotel.name} ({pkg.nights} nights)
                        {pkg.hotel.totalPrice
                          ? ` · ${formatCurrency(pkg.hotel.totalPrice, pkg.currency)}`
                          : ""}
                      </p>
                    </div>

                    <div className="mt-auto pt-2">
                      <PriceBadge
                        amount={pkg.estimatedTotal}
                        currency={pkg.currency}
                        suffix="estimated total"
                        source="Flight + Hotel"
                        checkedAt={pkg.priceCheckedAt}
                        isStale={meta.isStale}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#007BA7]/12 pt-3 dark:border-white/10">
                  <a
                    href={pkg.flight.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-surface-subtle inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold text-ink-primary hover:bg-white/80 dark:hover:bg-white/12"
                  >
                    Book flight
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <a
                    href={pkg.hotel.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-surface-subtle inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold text-ink-primary hover:bg-white/80 dark:hover:bg-white/12"
                  >
                    Book hotel
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </GlassCard>
            ))}
          </div>
        </section>
      ) : null}

      {/* 3. Recommended Hotels */}
      {data.hotels.length > 0 ? (
        <section aria-labelledby="hotels-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#007BA7]/15 text-brand-accent">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2
                id="hotels-heading"
                className="text-xl font-bold tracking-tight text-ink-primary sm:text-2xl"
              >
                Recommended Hotels
              </h2>
            </div>
            <Link
              href="/explore?tab=hotels"
              className="text-sm font-semibold text-brand-accent hover:underline"
            >
              Browse hotels →
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.hotels.map((hotel) => (
              <GlassCard
                key={hotel.id}
                interactive
                className="flex flex-col gap-4 overflow-hidden p-3.5"
              >
                <div className="relative overflow-hidden rounded-2xl">
                  {hotel.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={hotel.imageUrl}
                      alt={hotel.name}
                      className="h-44 w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <ImagePlaceholder label={hotel.destination} />
                  )}
                  {typeof hotel.rating === "number" ? (
                    <span className="glass-surface-strong absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold text-ink-primary">
                      <Star
                        className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                        aria-hidden="true"
                      />
                      {hotel.rating.toFixed(1)}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col gap-2 px-1 pb-1">
                  <div>
                    <h3 className="line-clamp-1 text-base font-bold text-ink-primary">
                      {hotel.name}
                    </h3>
                    <p className="text-xs text-ink-muted">
                      {hotel.location ? `${hotel.location} · ` : ""}
                      {hotel.destination}
                      {typeof hotel.reviews === "number"
                        ? ` · ${hotel.reviews.toLocaleString("en-IN")} reviews`
                        : ""}
                    </p>
                  </div>

                  {hotel.amenities.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {hotel.amenities.slice(0, 3).map((amenity) => (
                        <span
                          key={amenity}
                          className="rounded-full bg-[#007BA7]/8 px-2 py-0.5 text-[11px] font-medium text-ink-secondary dark:bg-white/8"
                        >
                          {amenity}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-auto space-y-3 border-t border-[#007BA7]/12 pt-3 dark:border-white/10">
                    <PriceBadge
                      amount={hotel.pricePerNight ?? hotel.totalPrice}
                      currency={hotel.currency}
                      suffix={hotel.pricePerNight ? "/ night" : "total"}
                      source={hotel.bookingSource}
                      checkedAt={hotel.priceCheckedAt}
                      isStale={meta.isStale}
                    />
                    <a
                      href={hotel.bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[#007BA7] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#006388]"
                    >
                      View &amp; book on {hotel.bookingSource}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
