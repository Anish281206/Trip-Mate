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
      {/* Live tool progress while running; quiet expandable line once finished */}
      {hasTools ? (
        isRunning ? (
          <div
            className="inline-flex items-center gap-2 rounded-lg bg-black/5 px-3 py-1.5 text-xs font-medium text-ink-secondary dark:bg-white/8"
            aria-live="polite"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
            <span>{runningTools.map((t) => t.label).join(" · ")}</span>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setToolsExpanded((p) => !p)}
              aria-expanded={toolsExpanded}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-ink-muted transition-colors duration-150 hover:text-ink-primary"
            >
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>
                Checked {tools!.length} live travel{" "}
                {tools!.length === 1 ? "source" : "sources"}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  toolsExpanded ? "rotate-180" : ""
                }`}
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </button>

            {toolsExpanded ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tools!.map((t) => (
                  <span
                    key={t.id}
                    className="glass-surface-subtle inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-ink-secondary"
                  >
                    {t.status === "done" ? (
                      <CheckCircle2 className="h-3 w-3 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <AlertCircle className="h-3 w-3 text-amber-600 dark:text-amber-400" strokeWidth={1.5} aria-hidden="true" />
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
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {images!.slice(0, 6).map((img) => (
            <figure
              key={img.imageUrl}
              className="relative overflow-hidden rounded-lg border border-black/8 dark:border-white/8"
            >
              <SafeImage
                src={img.thumbnailUrl ?? img.imageUrl}
                alt={img.title}
                fallbackLabel={img.title}
                className="h-32 w-full object-cover sm:h-36"
              />
              {img.sourceName ? (
                <figcaption className="truncate bg-black/55 px-2 py-1 text-[10px] text-white/90">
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
          <p className="text-xs font-medium text-ink-muted">Verified flights</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {flights!.slice(0, 4).map((f) => (
              <div
                key={f.id}
                className="glass-surface-subtle flex flex-col justify-between gap-2 rounded-xl p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-primary">
                      {f.airline}
                      {f.flightNumber ? (
                        <span className="ml-1.5 font-mono text-xs text-ink-muted">
                          {f.flightNumber}
                        </span>
                      ) : null}
                    </p>
                    <p className="font-mono text-xs text-ink-secondary">
                      {f.origin} → {f.destination} ·{" "}
                      {f.stops === 0
                        ? "Non-stop"
                        : `${f.stops} stop${f.stops > 1 ? "s" : ""}`}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-medium text-ink-primary tabular-nums">
                    {formatCurrency(f.price, f.currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-black/8 pt-2 font-mono text-[11px] text-ink-muted tabular-nums dark:border-white/8">
                  <span className="truncate">
                    {f.bookingSource} · {formatCheckedAt(f.priceCheckedAt)}
                  </span>
                  <a
                    href={f.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-0.5 font-sans font-medium text-brand-accent hover:underline"
                  >
                    Book
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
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
          <p className="text-xs font-medium text-ink-muted">Verified stays</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {hotels!.slice(0, 4).map((h) => (
              <div
                key={h.id}
                className="glass-surface-subtle flex flex-col justify-between gap-2 rounded-xl p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-primary">
                      {h.name}
                    </p>
                    <p className="flex flex-wrap items-center gap-1.5 text-xs text-ink-secondary tabular-nums">
                      {typeof h.rating === "number" ? (
                        <span className="inline-flex items-center gap-0.5 font-mono text-ink-primary">
                          <Star
                            className="h-3 w-3 fill-current text-ink-secondary"
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                          {h.rating.toFixed(1)}
                        </span>
                      ) : null}
                      {h.location ? <span className="truncate">{h.location}</span> : null}
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="font-mono text-sm font-medium text-ink-primary">
                      {formatCurrency(
                        h.pricePerNight ?? h.totalPrice ?? 0,
                        h.currency
                      )}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      {h.pricePerNight ? "/ night" : "total"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-black/8 pt-2 font-mono text-[11px] text-ink-muted tabular-nums dark:border-white/8">
                  <span className="truncate">
                    {h.bookingSource} · {formatCheckedAt(h.priceCheckedAt)}
                  </span>
                  <a
                    href={h.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-0.5 font-sans font-medium text-brand-accent hover:underline"
                  >
                    Book
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Destination Ideas */}
      {hasDestinations ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {destinations!.slice(0, 4).map((d) => (
            <div
              key={d.id}
              className="glass-surface-subtle flex items-center justify-between gap-3 rounded-xl p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink-primary">
                  {d.name}
                  {d.country ? `, ${d.country}` : ""}
                </p>
                <p className="font-mono text-[11px] text-ink-muted tabular-nums">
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
                className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-brand-accent hover:underline"
              >
                View
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              </a>
            </div>
          ))}
        </div>
      ) : null}

      {/* Cited Places / Restaurants */}
      {hasPlaces ? (
        <div className="space-y-2">
          <p className="text-xs font-medium text-ink-muted">On Google Maps</p>
          <div className="flex flex-wrap gap-1.5">
            {places!.slice(0, 6).map((p) => (
              <a
                key={p.id}
                href={p.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-surface-subtle glass-interactive inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-ink-primary tabular-nums"
              >
                <span>{p.name}</span>
                {typeof p.rating === "number" ? (
                  <span className="font-mono text-[11px] text-ink-muted">
                    {p.rating.toFixed(1)}
                  </span>
                ) : null}
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-ink-muted"
                  strokeWidth={1.5}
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
