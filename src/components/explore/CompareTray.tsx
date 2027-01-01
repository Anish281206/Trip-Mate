"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Award,
  Clock,
  ExternalLink,
  Scale,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";
import { formatCheckedAt, formatCurrency } from "@/lib/utils";
import type { ComparableOffer } from "./types";

interface CompareTrayProps {
  items: ComparableOffer[];
  onRemove: (id: string) => void;
  onClear: () => void;
}

export function CompareTray({ items, onRemove, onClear }: CompareTrayProps) {
  const prefersReducedMotion = useReducedMotion();
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (items.length === 0 && modalOpen) {
      setModalOpen(false);
    }
  }, [items.length, modalOpen]);

  useEffect(() => {
    if (!modalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [modalOpen]);

  if (items.length === 0) return null;

  const prices = items
    .map((i) => i.price)
    .filter((p): p is number => typeof p === "number" && p > 0);
  const lowestPrice = prices.length > 0 ? Math.min(...prices) : null;

  const ratings = items
    .map((i) => i.rating)
    .filter((r): r is number => typeof r === "number" && r > 0);
  const highestRating = ratings.length > 0 ? Math.max(...ratings) : null;

  return (
    <>
      {/* Floating tray coordinated cleanly above the bottom navbar on all screen sizes */}
      <div className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-30 flex justify-center px-4 pointer-events-none">
        <div className="glass-surface-strong pointer-events-auto flex w-full max-w-xl items-center justify-between gap-2 rounded-2xl px-3 py-2 sm:gap-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#007BA7] text-white">
              <Scale className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-ink-primary sm:text-sm">
                <span className="font-mono">{items.length}</span> selected
                <span className="ml-1.5 hidden font-mono text-xs text-ink-muted sm:inline">
                  / 4 max
                </span>
              </p>
              <p className="hidden truncate text-xs text-ink-secondary sm:block">
                {items.map((i) => i.title).join(" · ")}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear comparison"
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-[10px] px-2.5 text-xs font-medium text-ink-secondary transition-colors duration-150 hover:bg-rose-500/10 hover:text-rose-600 sm:px-3 dark:hover:text-rose-300"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden sm:inline">Clear</span>
            </button>
            <GlassButton size="sm" onClick={() => setModalOpen(true)}>
              <span className="sm:hidden">Compare</span>
              <span className="hidden sm:inline">Compare side-by-side</span>
            </GlassButton>
          </div>
        </div>
      </div>

      {/* Side-by-side Comparison Modal */}
      <AnimatePresence>
        {modalOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Side-by-side offer comparison"
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              onClick={() => setModalOpen(false)}
              className="absolute inset-0 bg-black/55 backdrop-blur-xs"
            />

            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 18, scale: 0.97 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 12, scale: 0.97 }
              }
              transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
              className="glass-surface-strong relative z-10 flex max-h-[88dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-black/8 px-5 py-4 dark:border-white/8">
                <div>
                  <h2 className="text-lg font-medium text-ink-primary sm:text-xl">
                    Side-by-side provider comparison
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    Compare live fares, sources, check times, and book directly
                    on the provider&apos;s site.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close comparison"
                  className="glass-surface-subtle flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-ink-secondary hover:text-ink-primary"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <div className="overflow-auto p-4 sm:p-6">
                <p className="mb-2 text-xs text-ink-muted md:hidden">
                  Swipe left or right to compare all providers
                </p>
                <table className="w-full min-w-[580px] border-collapse text-left text-xs tabular-nums sm:text-sm">
                  <thead>
                    <tr className="border-b border-black/8 dark:border-white/8">
                      <th className="w-36 py-3 pr-3 text-xs font-medium text-ink-muted">
                        Feature
                      </th>
                      {items.map((item) => (
                        <th
                          key={item.id}
                          className="min-w-[190px] px-3 py-3 align-top"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-bold text-ink-primary">
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-xs font-normal text-ink-muted">
                                {item.subtitle}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemove(item.id)}
                              aria-label={`Remove ${item.title} from comparison`}
                              className="cursor-pointer rounded-full p-1 text-ink-muted hover:bg-rose-500/15 hover:text-rose-600"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#007BA7]/12 dark:divide-white/10">
                    {/* Price */}
                    <tr>
                      <td className="py-3.5 pr-3 font-semibold text-ink-secondary">
                        Price
                      </td>
                      {items.map((item) => {
                        const isBest =
                          lowestPrice !== null &&
                          item.price === lowestPrice &&
                          items.length > 1;
                        return (
                          <td key={item.id} className="px-3 py-3.5">
                            <div className="space-y-1">
                              <span className="text-lg font-extrabold text-ink-primary">
                                {typeof item.price === "number"
                                  ? formatCurrency(item.price, item.currency)
                                  : "Check site"}
                              </span>
                              {item.priceSuffix ? (
                                <span className="ml-1 text-xs text-ink-muted">
                                  {item.priceSuffix}
                                </span>
                              ) : null}
                              {isBest ? (
                                <div>
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                                    <Award className="h-3 w-3" aria-hidden="true" />
                                    Lowest price
                                  </span>
                                </div>
                              ) : null}
                              {item.isEstimatePackage ? (
                                <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                  Estimated total (not a bookable package)
                                </p>
                              ) : null}
                            </div>
                          </td>
                        );
                      })}
                    </tr>

                    {/* Provider / Source */}
                    <tr>
                      <td className="py-3.5 pr-3 font-semibold text-ink-secondary">
                        Provider / Source
                      </td>
                      {items.map((item) => (
                        <td key={item.id} className="px-3 py-3.5">
                          <span className="inline-flex rounded-full bg-[#007BA7]/12 px-2.5 py-1 text-xs font-semibold text-brand-accent dark:bg-white/10">
                            {item.source}
                          </span>
                        </td>
                      ))}
                    </tr>

                    {/* Price checked at */}
                    <tr>
                      <td className="py-3.5 pr-3 font-semibold text-ink-secondary">
                        Price checked at
                      </td>
                      {items.map((item) => (
                        <td
                          key={item.id}
                          className="px-3 py-3.5 text-xs text-ink-muted"
                        >
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {formatCheckedAt(item.checkedAt)}
                          </span>
                        </td>
                      ))}
                    </tr>

                    {/* Rating */}
                    <tr>
                      <td className="py-3.5 pr-3 font-semibold text-ink-secondary">
                        Rating
                      </td>
                      {items.map((item) => {
                        const isTop =
                          highestRating !== null &&
                          item.rating === highestRating &&
                          items.length > 1;
                        return (
                          <td key={item.id} className="px-3 py-3.5">
                            {typeof item.rating === "number" ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 font-bold text-ink-primary">
                                  <Star
                                    className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                                    aria-hidden="true"
                                  />
                                  {item.rating.toFixed(1)}
                                </span>
                                {item.reviews ? (
                                  <span className="text-xs text-ink-muted">
                                    ({item.reviews.toLocaleString("en-IN")})
                                  </span>
                                ) : null}
                                {isTop ? (
                                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                                    Top rated
                                  </span>
                                ) : null}
                              </div>
                            ) : (
                              <span className="text-xs text-ink-muted">N/A</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>

                    {/* Duration & Trip Type */}
                    <tr>
                      <td className="py-3.5 pr-3 font-semibold text-ink-secondary">
                        Duration &amp; Type
                      </td>
                      {items.map((item) => (
                        <td
                          key={item.id}
                          className="px-3 py-3.5 text-xs text-ink-secondary"
                        >
                          {[item.durationLabel, item.tripTypeLabel]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </td>
                      ))}
                    </tr>

                    {/* Highlights */}
                    <tr>
                      <td className="py-3.5 pr-3 font-semibold text-ink-secondary">
                        Details &amp; Highlights
                      </td>
                      {items.map((item) => (
                        <td
                          key={item.id}
                          className="px-3 py-3.5 align-top text-xs text-ink-secondary"
                        >
                          <ul className="space-y-1">
                            {[...item.badges.slice(0, 3), ...item.highlights.slice(0, 3)].map(
                              (h) => (
                                <li key={h}>• {h}</li>
                              )
                            )}
                          </ul>
                        </td>
                      ))}
                    </tr>

                    {/* Booking links */}
                    <tr>
                      <td className="py-3.5 pr-3 font-semibold text-ink-secondary">
                        Book on Provider
                      </td>
                      {items.map((item) => (
                        <td key={item.id} className="px-3 py-3.5">
                          <div className="flex flex-col gap-1.5">
                            {item.bookingActions.map((act) => (
                              <a
                                key={act.label + act.url}
                                href={act.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#007BA7] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#006388]"
                              >
                                <span>{act.label}</span>
                                <ExternalLink
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                              </a>
                            ))}
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
