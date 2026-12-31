"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

interface SafeImageProps {
  src?: string;
  alt: string;
  fallbackLabel?: string;
  className?: string;
}

export function SafeImage({
  src,
  alt,
  fallbackLabel,
  className,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-gradient-to-br from-[#007BA7]/20 via-sky-200/20 to-[#007BA7]/8 text-ink-secondary dark:from-[#007BA7]/30 dark:via-[#0c4a6e]/25 dark:to-[#04101a]",
          className
        )}
      >
        <span className="px-4 text-center text-xs font-semibold tracking-wider uppercase opacity-75">
          {fallbackLabel ?? alt}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
