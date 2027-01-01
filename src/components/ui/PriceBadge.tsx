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
          <span className="font-mono text-lg font-medium text-ink-primary">
            {formatCurrency(amount, currency)}
          </span>
        ) : (
          <span className="text-sm font-medium text-ink-secondary">
            Live rate
          </span>
        )}
        {suffix ? (
          <span className="text-xs text-ink-muted">{suffix}</span>
        ) : null}
      </div>

      <p className="truncate font-mono text-[11px] text-ink-muted tabular-nums">
        <span className="text-ink-secondary">{source}</span>
        <span className="mx-1.5 opacity-50">·</span>
        <span>{formatCheckedAt(checkedAt)}</span>
        {isStale ? (
          <>
            <span className="mx-1.5 opacity-50">·</span>
            <span className="text-amber-700 dark:text-amber-300">Cached</span>
          </>
        ) : null}
      </p>
    </div>
  );
}
