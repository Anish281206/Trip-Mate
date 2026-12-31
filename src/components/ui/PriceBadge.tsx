import React from "react";
import { formatCheckedAt, formatCurrency, cn } from "@/lib/utils";

interface PriceBadgeProps {
  amount?: number;
  currency: string;
  suffix?: string;
  source: string;
  checkedAt: string;
  isStale?: boolean;
  className?: string;
}

export function PriceBadge({
  amount,
  currency,
  suffix,
  source,
  checkedAt,
  isStale = false,
  className,
}: PriceBadgeProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex flex-wrap items-baseline gap-1.5 tabular-nums">
        {typeof amount === "number" ? (
          <span className="text-lg font-bold tracking-tight text-ink-primary sm:text-xl">
            {formatCurrency(amount, currency)}
          </span>
        ) : (
          <span className="text-sm font-semibold text-ink-secondary">
            View live rate
          </span>
        )}
        {suffix ? (
          <span className="text-xs text-ink-muted">{suffix}</span>
        ) : null}
      </div>

      <p className="truncate text-[11px] text-ink-muted tabular-nums">
        <span className="font-medium text-ink-secondary">{source}</span>
        <span className="mx-1.5 opacity-50">·</span>
        <span>Checked {formatCheckedAt(checkedAt)}</span>
        {isStale ? (
          <>
            <span className="mx-1.5 opacity-50">·</span>
            <span className="font-semibold text-amber-700 dark:text-amber-300">
              Cached
            </span>
          </>
        ) : null}
      </p>
    </div>
  );
}
