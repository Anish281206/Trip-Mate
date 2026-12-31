"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Star,
} from "lucide-react";
import { formatCheckedAt, formatCurrency } from "@/lib/utils";
import { SafeImage } from "@/components/ui/SafeImage";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { ItineraryCard } from "./ItineraryCard";
import type { AssistantMetadata } from "@/types/chat";

export function MessageAttachments({ metadata }: { metadata: AssistantMetadata }) {
  const [toolsExpanded, setToolsExpanded] = useState(false);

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
  const runningTools = (tools ?? []).filter((t) => t.status === "running");
  const isRunning = runningTools.length > 0;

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
      {/* Live tool progress while running; quiet single disclosure line once done */}
      {hasTools ? (
        isRunning ? (
          <div
            className="inline-flex items-center gap-2 rounded-full bg-[#007BA7]/10 px-3 py-1 text-xs font-medium text-brand-accent dark:bg-white/8"
            aria-live="polite"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>
              {runningTools.map((t) => t.label).join(" · ")}...
            </span>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setToolsExpanded((p) => !p)}
              aria-expanded={toolsExpanded}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary"
            >
              <CheckCircle2
                className="h-3.5 w-3.5 text-brand-accent"
                aria-hidden="true"
              />
              <span>
                Checked {tools!.length} live travel{" "}
                {tools!.length === 1 ? "source" : "sources"}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  toolsExpanded ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {toolsExpanded ? (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {tools!.map((t) => (
                  <span
                    key={t.id}
                    className="glass-surface-subtle inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] text-ink-secondary"
                  >
                    {t.status === "done" ? (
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
          </div>
        )
      ) : null}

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
              className="group relative overflow-hidden rounded-2xl border border-[#007BA7]/10 dark:border-white/10"
            >
              <SafeImage
                src={img.thumbnailUrl ?? img.imageUrl}
                alt={img.title}
                fallbackLabel={img.title}
                className="h-32 w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] sm:h-36"
              />
              {img.sourceName ? (
                <figcaption className="truncate bg-black/55 px-2.5 py-1 text-[10px] text-white/90 backdrop-blur-xs">
                  {img.sourceName}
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
          <p className="text-[11px] font-bold tracking-wider text-ink-muted uppercase">
            Verified Flights
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {flights!.slice(0, 4).map((f) => (
              <div
                key={f.id}
                className="glass-surface-subtle flex flex-col justify-between gap-2 rounded-2xl p-3.5"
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
                        : `${f.stops} stop${f.stops > 1 ? "s" : ""}`}{" "}
                      · {f.tripType === "round_trip" ? "Round trip" : "One-way"}
                    </p>
                  </div>
                  <span className="text-base font-bold text-ink-primary tabular-nums">
                    {formatCurrency(f.price, f.currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#007BA7]/10 pt-2 text-[11px] text-ink-muted tabular-nums dark:border-white/8">
                  <span className="truncate">
                    {f.bookingSource} · {formatCheckedAt(f.priceCheckedAt)}
                  </span>
                  <a
                    href={f.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-brand-accent hover:underline"
                  >
                    Book
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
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
          <p className="text-[11px] font-bold tracking-wider text-ink-muted uppercase">
            Verified Stays
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {hotels!.slice(0, 4).map((h) => (
              <div
                key={h.id}
                className="glass-surface-subtle flex flex-col justify-between gap-2 rounded-2xl p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink-primary">
                      {h.name}
                    </p>
                    <p className="flex flex-wrap items-center gap-1.5 text-xs text-ink-secondary tabular-nums">
                      {typeof h.rating === "number" ? (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-ink-primary">
                          <Star
                            className="h-3 w-3 fill-amber-400 text-amber-400"
                            aria-hidden="true"
                          />
                          {h.rating.toFixed(1)}
                        </span>
                      ) : null}
                      {h.location ? <span className="truncate">{h.location}</span> : null}
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-base font-bold text-ink-primary">
                      {formatCurrency(
                        h.pricePerNight ?? h.totalPrice ?? 0,
                        h.currency
                      )}
                    </p>
                    <p className="text-[10px] text-ink-muted">
                      {h.pricePerNight ? "/ night" : "total"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#007BA7]/10 pt-2 text-[11px] text-ink-muted tabular-nums dark:border-white/8">
                  <span className="truncate">
                    {h.bookingSource} · {formatCheckedAt(h.priceCheckedAt)}
                  </span>
                  <a
                    href={h.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-brand-accent hover:underline"
                  >
                    Book
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Destination Ideas */}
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
                <p className="text-[11px] text-ink-muted tabular-nums">
                  {d.flightPrice
                    ? `From ${formatCurrency(d.flightPrice, d.currency)}`
                    : "Explore fares"}{" "}
                  · {formatCheckedAt(d.priceCheckedAt)}
                </p>
              </div>
              <a
                href={d.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-brand-accent hover:underline"
              >
                View
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          ))}
        </div>
      ) : null}

      {/* Cited Places / Restaurants */}
      {hasPlaces ? (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold tracking-wider text-ink-muted uppercase">
            On Google Maps
          </p>
          <div className="flex flex-wrap gap-1.5">
            {places!.slice(0, 6).map((p) => (
              <a
                key={p.id}
                href={p.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-surface-subtle glass-interactive inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-ink-primary tabular-nums"
              >
                <span>{p.name}</span>
                {typeof p.rating === "number" ? (
                  <span className="text-[11px] text-ink-muted">
                    {p.rating.toFixed(1)}
                  </span>
                ) : null}
                <ArrowUpRight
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
