"use client";

import React, { useState } from "react";
import { Download, FileCheck2, Loader2 } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";
import { StatusBanner } from "@/components/ui/StatusBanner";

export function ItineraryCard({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async () => {
    setDownloading(true);
    setError(null);
    try {
      const res = await fetch(`/api/itineraries/${id}/pdf`);
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `Failed to build PDF (HTTP ${res.status})`);
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const safeName =
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 60) || "tripmate-itinerary";
      link.download = `${safeName}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download PDF.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-2 pt-2">
      <div className="glass-surface-strong flex flex-col justify-between gap-3 rounded-2xl border-[#007BA7]/30 p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#007BA7] text-white shadow-sm">
            <FileCheck2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-brand-accent uppercase">
              Itinerary Ready
            </p>
            <p className="truncate text-sm font-bold text-ink-primary">
              {title}
            </p>
          </div>
        </div>

        <GlassButton
          size="sm"
          onClick={handleDownload}
          disabled={downloading}
          className="shrink-0"
        >
          {downloading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Building PDF...
            </>
          ) : (
            <>
              <Download className="h-4 w-4" aria-hidden="true" />
              Download PDF
            </>
          )}
        </GlassButton>
      </div>

      {error ? <StatusBanner tone="error">{error}</StatusBanner> : null}
    </div>
  );
}
