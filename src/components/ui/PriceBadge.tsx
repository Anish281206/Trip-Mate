import React from "react";
import { Clock } from "lucide-react";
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
    <div className={cn("space-y-1.5", className)}>
      <div className="flex flex-wrap items-baseline gap-1.5">
        {typeof amount === "number" ? (
          <span className="text-xl font-extrabold tracking-tight text-ink-primary">
            {formatCurrency(amount, currency)}
          </span>
        ) : (
          <span className="text-sm font-semibold text-ink-secondary">
            Check live price
          </span>
        )}
        {suffix ? (
          <span className="text-xs font-medium text-ink-muted">{suffix}</span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-ink-muted">
        <span className="inline-flex items-center rounded-full bg-[#007BA7]/10 px-2 py-0.5 font-semibold text-brand-accent dark:bg-white/10">
          {source}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
          Checked {formatCheckedAt(checkedAt)}
        </span>
        {isStale ? (
          <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-800 dark:text-amber-300">
            Cached
          </span>
        ) : null}
      </div>
    </div>
  );
}
