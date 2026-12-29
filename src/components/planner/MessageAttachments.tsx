"use client";

import React from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Plane,
  Star,
} from "lucide-react";
import { formatCheckedAt, formatCurrency } from "@/lib/utils";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { ItineraryCard } from "./ItineraryCard";
import type { AssistantMetadata } from "@/types/chat";

export function MessageAttachments({ metadata }: { metadata: AssistantMetadata }) {
  const {
    tools,
    images,
    flights,
    hotels,
    places,
    destinations,
    itinerary,
    warnings,
  } = metadata;

  const hasTools = Boolean(tools && tools.length > 0);
  const hasImages = Boolean(images && images.length > 0);
  const hasFlights = Boolean(flights && flights.length > 0);
  const hasHotels = Boolean(hotels && hotels.length > 0);
  const hasPlaces = Boolean(places && places.length > 0);
  const hasDestinations = Boolean(
    destinations && destinations.length > 0 && !hasFlights && !hasHotels
  );

  if (
    !hasTools &&
    !hasImages &&
    !hasFlights &&
    !hasHotels &&
    !hasPlaces &&
    !hasDestinations &&
    !itinerary &&
    (!warnings || warnings.length === 0)
  ) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Live tool execution pills */}
      {hasTools ? (
        <div className="flex flex-wrap gap-1.5" aria-label="Live data searches">
          {tools!.map((t) => (
            <span
              key={t.id}
              className="glass-surface-subtle inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium text-ink-secondary"
            >
              {t.status === "running" ? (
                <Loader2
                  className="h-3 w-3 animate-spin text-brand-accent"
                  aria-hidden="true"
                />
              ) : t.status === "done" ? (
                <CheckCircle2
                  className="h-3 w-3 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="h-3 w-3 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
              )}
              <span>{t.summary ? `${t.label}: ${t.summary}` : t.label}</span>
            </span>
          ))}
        </div>
      ) : null}

      {/* Stale / warning banners */}
      {warnings && warnings.length > 0 ? (
        <StatusBanner tone="warning" title="Cache notice">
          <ul className="list-inside list-disc space-y-0.5 text-xs">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </StatusBanner>
      ) : null}

      {/* Destination Photos */}
      {hasImages ? (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {images!.slice(0, 6).map((img) => (
            <figure
              key={img.imageUrl}
              className="glass-surface-subtle group relative overflow-hidden rounded-2xl"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.thumbnailUrl ?? img.imageUrl}
                alt={img.title}
                loading="lazy"
                className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:h-36"
              />
              {img.sourceName ? (
                <figcaption className="truncate bg-black/55 px-2.5 py-1 text-[10px] text-white backdrop-blur-sm">
                  {img.title} · {img.sourceName}
                </figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      ) : null}

      {/* Download PDF CTA */}
      {itinerary ? (
        <ItineraryCard id={itinerary.id} title={itinerary.title} />
      ) : null}

      {/* Live Flight Offers */}
      {hasFlights ? (
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-ink-secondary uppercase">
            <Plane className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
            Live Flight Quotes
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {flights!.slice(0, 4).map((f) => (
              <div
                key={f.id}
                className="glass-surface-subtle flex flex-col justify-between gap-2.5 rounded-2xl p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-ink-primary">
                      {f.airline}
                      {f.flightNumber ? (
                        <span className="ml-1.5 text-xs font-normal text-ink-muted">
                          {f.flightNumber}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {f.origin} → {f.destination} ·{" "}
                      {f.stops === 0
                        ? "Non-stop"
                        : `${f.stops} stop${f.stops > 1 ? "s" : ""}`}
                      {f.tripType === "round_trip" ? " · Round trip" : " · One-way"}
                    </p>
                  </div>
                  <span className="text-base font-extrabold text-ink-primary">
                    {formatCurrency(f.price, f.currency)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#007BA7]/12 pt-2 text-[11px] text-ink-muted dark:border-white/10">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {f.bookingSource} · Checked {formatCheckedAt(f.priceCheckedAt)}
                  </span>
                  <a
                    href={f.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:underline"
                  >
                    Book
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Live Hotel Offers */}
      {hasHotels ? (
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-ink-secondary uppercase">
            <Building2
              className="h-3.5 w-3.5 text-brand-accent"
              aria-hidden="true"
            />
            Live Hotel Quotes
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {hotels!.slice(0, 4).map((h) => (
              <div
                key={h.id}
                className="glass-surface-subtle flex flex-col justify-between gap-2.5 rounded-2xl p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink-primary">
                      {h.name}
                    </p>
                    <p className="flex flex-wrap items-center gap-1.5 text-xs text-ink-secondary">
                      {typeof h.rating === "number" ? (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-ink-primary">
                          <Star
                            className="h-3 w-3 fill-amber-400 text-amber-400"
                            aria-hidden="true"
                          />
                          {h.rating.toFixed(1)}
                        </span>
                      ) : null}
                      {h.location ? <span>{h.location}</span> : null}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-base font-extrabold text-ink-primary">
                      {formatCurrency(
                        h.pricePerNight ?? h.totalPrice ?? 0,
                        h.currency
                      )}
                    </p>
                    <p className="text-[10px] text-ink-muted">
                      {h.pricePerNight ? "per night" : "total stay"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#007BA7]/12 pt-2 text-[11px] text-ink-muted dark:border-white/10">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {h.bookingSource} · Checked {formatCheckedAt(h.priceCheckedAt)}
                  </span>
                  <a
                    href={h.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:underline"
                  >
                    Book
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Destination Ideas (when browsing inspiration) */}
      {hasDestinations ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {destinations!.slice(0, 4).map((d) => (
            <div
              key={d.id}
              className="glass-surface-subtle flex items-center justify-between gap-3 rounded-2xl p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink-primary">
                  {d.name}
                  {d.country ? `, ${d.country}` : ""}
                </p>
                <p className="text-[11px] text-ink-muted">
                  {d.flightPrice
                    ? `Flights from ${formatCurrency(d.flightPrice, d.currency)}`
                    : "Explore flights"}{" "}
                  · Checked {formatCheckedAt(d.priceCheckedAt)}
                </p>
              </div>
              <a
                href={d.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 text-xs font-semibold text-brand-accent hover:underline"
              >
                View →
              </a>
            </div>
          ))}
        </div>
      ) : null}

      {/* Cited Places / Restaurants */}
      {hasPlaces ? (
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-ink-secondary uppercase">
            <MapPin
              className="h-3.5 w-3.5 text-brand-accent"
              aria-hidden="true"
            />
            Verified Places on Google Maps
          </p>
          <div className="flex flex-wrap gap-2">
            {places!.slice(0, 6).map((p) => (
              <a
                key={p.id}
                href={p.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-surface-subtle glass-interactive inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-ink-primary"
              >
                <span>{p.name}</span>
                {typeof p.rating === "number" ? (
                  <span className="inline-flex items-center gap-0.5 text-[11px] text-ink-secondary">
                    <Star
                      className="h-3 w-3 fill-amber-400 text-amber-400"
                      aria-hidden="true"
                    />
                    {p.rating.toFixed(1)}
                  </span>
                ) : null}
                <ExternalLink
                  className="h-3 w-3 text-ink-muted"
                  aria-hidden="true"
                />
              </a>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
