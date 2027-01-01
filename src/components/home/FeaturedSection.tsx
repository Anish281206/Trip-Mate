import React from "react";
import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { PriceBadge } from "@/components/ui/PriceBadge";
import { SafeImage } from "@/components/ui/SafeImage";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { formatCheckedAt, formatCurrency } from "@/lib/utils";
import type { CachedResult, HomepageFeaturedPayload } from "@/types/travel";

interface FeaturedSectionProps {
  result: CachedResult<HomepageFeaturedPayload>;
  origin: string;
  currency: string;
}

export function FeaturedSection({
  result,
  origin,
  currency,
}: FeaturedSectionProps) {
  if (!result.ok) {
    return (
      <section className="space-y-4" aria-labelledby="live-cache-status">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="live-cache-status"
            className="text-xl font-bold tracking-[-0.02em] text-ink-primary"
          >
            From {origin}
          </h2>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-accent hover:underline"
          >
            Search live
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <StatusBanner tone="warning" title="Daily homepage cache not populated yet">
          <p>{result.error}</p>
          <p className="mt-2 text-xs opacity-90">
            Run{" "}
            <code className="rounded bg-black/10 px-1.5 py-0.5 dark:bg-white/10">
              npm run refresh:home -- --force
            </code>{" "}
            once to fill live {origin} / {currency} destinations, hotels, and
            estimated packages.
          </p>
        </StatusBanner>
      </section>
    );
  }

  const { data, meta } = result;
  // 1 lead (2-col) + 4 supporting cards = 6 grid slots, filling exact full rows
  // on mobile (1-col), tablet (2-col), and desktop (3-col) with zero orphan gaps.
  const visibleDestinations = data.destinations.slice(0, 5);
  const [leadDestination, ...otherDestinations] = visibleDestinations;

  return (
    <div className="space-y-12 sm:space-y-14">
      {meta.isStale ? (
        <StatusBanner tone="warning" title="Showing last cached daily recommendations">
          {meta.staleReason ??
            `Prices last checked at ${formatCheckedAt(meta.fetchedAt)}.`}
        </StatusBanner>
      ) : null}

      {/* 1. Asymmetric Editorial Destinations Grid */}
      <section aria-labelledby="destinations-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="destinations-heading"
              className="text-xl font-bold tracking-[-0.02em] text-ink-primary sm:text-2xl"
            >
              Destinations from {data.origin}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
              Refreshed daily · Last checked {formatCheckedAt(meta.fetchedAt)}
            </p>
          </div>
          <Link
            href="/explore?tab=destinations"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-accent hover:underline"
          >
            Explore all
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {!leadDestination ? (
          <StatusBanner tone="info">
            No destination results were returned in the last refresh.
          </StatusBanner>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {/* Lead 2-column editorial feature card */}
            <GlassCard
              interactive
              className="group relative flex min-w-0 flex-col justify-between overflow-hidden p-0 sm:col-span-2"
            >
              <div className="relative h-52 w-full overflow-hidden sm:h-72">
                <SafeImage
                  src={leadDestination.imageUrl}
                  alt={leadDestination.name}
                  fallbackLabel={leadDestination.airportCode ?? leadDestination.name}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

                <div className="absolute inset-x-4 bottom-3.5 flex flex-wrap items-end justify-between gap-3 text-white sm:inset-x-5 sm:bottom-4 sm:gap-4">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium tracking-wide text-white/80 uppercase">
                      Featured route · {data.origin}
                      {leadDestination.airportCode
                        ? ` → ${leadDestination.airportCode}`
                        : ""}
                    </p>
                    <h3 className="text-xl font-extrabold tracking-[-0.02em] sm:text-2xl">
                      {leadDestination.name}
                      {leadDestination.country ? (
                        <span className="ml-2 text-sm font-normal text-white/80 sm:text-base">
                          {leadDestination.country}
                        </span>
                      ) : null}
                    </h3>
                  </div>

                  {typeof leadDestination.flightPrice === "number" ? (
                    <div className="shrink-0 text-right tabular-nums">
                      <p className="text-[11px] text-white/75 sm:text-xs">Flights from</p>
                      <p className="text-xl font-extrabold sm:text-2xl">
                        {formatCurrency(
                          leadDestination.flightPrice,
                          leadDestination.currency
                        )}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:px-5 sm:py-3.5">
                <span className="min-w-0 truncate text-ink-muted tabular-nums">
                  {leadDestination.bookingSource} · Checked{" "}
                  {formatCheckedAt(leadDestination.priceCheckedAt)}
                  {leadDestination.startDate
                    ? ` · ${leadDestination.startDate}${
                        leadDestination.endDate
                          ? ` – ${leadDestination.endDate}`
                          : ""
                      }`
                    : ""}
                </span>

                <div className="flex shrink-0 items-center gap-3">
                  <a
                    href={leadDestination.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-ink-secondary hover:text-ink-primary"
                  >
                    Fares
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <Link
                    href={`/planner?prompt=${encodeURIComponent(
                      `Plan a trip from ${data.origin} to ${leadDestination.name}${
                        leadDestination.startDate
                          ? ` starting ${leadDestination.startDate}`
                          : ""
                      }`
                    )}`}
                    className="inline-flex h-8 items-center justify-center rounded-full bg-[#007BA7] px-4 font-semibold text-white transition-colors hover:bg-[#006388]"
                  >
                    Plan itinerary
                  </Link>
                </div>
              </div>
            </GlassCard>

            {/* Supporting destination cards */}
            {otherDestinations.map((dest) => (
              <GlassCard
                key={dest.id}
                interactive
                className="group flex min-w-0 flex-col gap-3.5 overflow-hidden p-3.5"
              >
                <div className="relative h-44 overflow-hidden rounded-2xl">
                  <SafeImage
                    src={dest.imageUrl}
                    alt={dest.name}
                    fallbackLabel={dest.airportCode ?? dest.name}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-1 flex-col gap-3 px-1">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="truncate text-base font-bold tracking-[-0.01em] text-ink-primary">
                        {dest.name}
                      </h3>
                      {dest.airportCode ? (
                        <span className="shrink-0 text-xs font-medium text-ink-muted">
                          {dest.airportCode}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary tabular-nums">
                      {[
                        dest.country,
                        dest.durationDays ? `${dest.durationDays} days` : null,
                        dest.startDate,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  <div className="mt-auto flex items-end justify-between gap-3 border-t border-[#007BA7]/10 pt-3 dark:border-white/8">
                    <PriceBadge
                      amount={dest.flightPrice}
                      currency={dest.currency}
                      source={dest.bookingSource}
                      checkedAt={dest.priceCheckedAt}
                      isStale={meta.isStale}
                      className="min-w-0 flex-1"
                    />
                    <div className="flex shrink-0 items-center gap-2 text-xs font-semibold">
                      <Link
                        href={`/planner?prompt=${encodeURIComponent(
                          `Plan a trip from ${data.origin} to ${dest.name}${
                            dest.startDate ? ` starting ${dest.startDate}` : ""
                          }`
                        )}`}
                        className="text-brand-accent hover:underline"
                      >
                        Plan
                      </Link>
                      <span className="text-ink-muted">·</span>
                      <a
                        href={dest.bookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${dest.name} fares`}
                        className="inline-flex items-center gap-0.5 text-ink-secondary hover:text-ink-primary"
                      >
                        Fares
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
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
        <section aria-labelledby="packages-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="packages-heading"
                className="text-xl font-bold tracking-[-0.02em] text-ink-primary sm:text-2xl"
              >
                Flight + Hotel Estimates
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Combined live quotes · Estimated totals, booked separately on
                each provider
              </p>
            </div>
            <Link
              href="/explore?tab=packages"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-accent hover:underline"
            >
              Compare packages
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
            {data.packages.map((pkg) => (
              <GlassCard
                key={pkg.id}
                interactive
                className="group flex min-w-0 flex-col justify-between gap-4 p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="h-36 shrink-0 overflow-hidden rounded-2xl sm:h-auto sm:w-38">
                    <SafeImage
                      src={pkg.imageUrl}
                      alt={pkg.destination}
                      fallbackLabel={pkg.destination}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-base font-bold tracking-[-0.01em] text-ink-primary sm:text-lg">
                        {pkg.title}
                      </h3>
                    </div>

                    <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                      {pkg.estimateLabel}
                    </p>

                    <div className="space-y-1 text-xs text-ink-secondary tabular-nums">
                      <p className="truncate">
                        <span className="font-medium text-ink-primary">
                          {pkg.flight.airline}
                        </span>{" "}
                        ({pkg.origin} → {pkg.flight.destination}) ·{" "}
                        {formatCurrency(pkg.flight.price, pkg.currency)}
                      </p>
                      <p className="truncate">
                        <span className="font-medium text-ink-primary">
                          {pkg.hotel.name}
                        </span>{" "}
                        ({pkg.nights}n)
                        {pkg.hotel.totalPrice
                          ? ` · ${formatCurrency(pkg.hotel.totalPrice, pkg.currency)}`
                          : ""}
                      </p>
                    </div>

                    <div className="mt-auto pt-1.5">
                      <PriceBadge
                        amount={pkg.estimatedTotal}
                        currency={pkg.currency}
                        suffix="est. total"
                        source="Live flight + hotel"
                        checkedAt={pkg.priceCheckedAt}
                        isStale={meta.isStale}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[#007BA7]/10 pt-3 text-xs font-semibold dark:border-white/8">
                  <Link
                    href={`/planner?prompt=${encodeURIComponent(
                      `Build a ${pkg.nights}-day itinerary from ${pkg.origin} to ${pkg.destination} (${pkg.startDate} to ${pkg.endDate})`
                    )}`}
                    className="text-brand-accent hover:underline"
                  >
                    Build itinerary →
                  </Link>
                  <div className="flex items-center gap-3">
                    <a
                      href={pkg.flight.bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-ink-secondary hover:text-ink-primary"
                    >
                      Flight
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <a
                      href={pkg.hotel.bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-ink-secondary hover:text-ink-primary"
                    >
                      Hotel
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </section>
      ) : null}

      {/* 3. Recommended Stays */}
      {data.hotels.length > 0 ? (
        <section aria-labelledby="hotels-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="hotels-heading"
                className="text-xl font-bold tracking-[-0.02em] text-ink-primary sm:text-2xl"
              >
                Stays Worth Comparing
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Live nightly rates from verified providers
              </p>
            </div>
            <Link
              href="/explore?tab=hotels"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-accent hover:underline"
            >
              Browse hotels
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {data.hotels.map((hotel) => (
              <GlassCard
                key={hotel.id}
                interactive
                className="group flex min-w-0 flex-col gap-3.5 overflow-hidden p-3.5"
              >
                <div className="relative h-44 overflow-hidden rounded-2xl">
                  <SafeImage
                    src={hotel.imageUrl}
                    alt={hotel.name}
                    fallbackLabel={hotel.destination}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                  {typeof hotel.rating === "number" ? (
                    <span className="glass-surface-strong absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold text-ink-primary tabular-nums">
                      <Star
                        className="h-3 w-3 fill-amber-400 text-amber-400"
                        aria-hidden="true"
                      />
                      {hotel.rating.toFixed(1)}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col gap-2 px-1">
                  <div>
                    <h3 className="line-clamp-1 text-base font-bold tracking-[-0.01em] text-ink-primary">
                      {hotel.name}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-ink-secondary tabular-nums">
                      {[
                        hotel.location,
                        hotel.destination,
                        typeof hotel.reviews === "number"
                          ? `${hotel.reviews.toLocaleString("en-IN")} reviews`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  {hotel.amenities.length > 0 ? (
                    <p className="truncate text-xs text-ink-muted">
                      {hotel.amenities.slice(0, 3).join(" · ")}
                    </p>
                  ) : null}

                  <div className="mt-auto flex items-end justify-between gap-3 border-t border-[#007BA7]/10 pt-3 dark:border-white/8">
                    <PriceBadge
                      amount={hotel.pricePerNight ?? hotel.totalPrice}
                      currency={hotel.currency}
                      suffix={hotel.pricePerNight ? "/ night" : "total"}
                      source={hotel.bookingSource}
                      checkedAt={hotel.priceCheckedAt}
                      isStale={meta.isStale}
                      className="min-w-0 flex-1"
                    />
                    <a
                      href={hotel.bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-accent hover:underline"
                    >
                      View deal
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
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
