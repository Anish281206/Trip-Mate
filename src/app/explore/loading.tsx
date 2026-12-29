export default function ExploreLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Explore"
      className="space-y-6"
    >
      <div className="space-y-2">
        <div className="h-8 w-72 animate-pulse rounded-2xl bg-[#007BA7]/15 dark:bg-white/10" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded-xl bg-[#007BA7]/10 dark:bg-white/8" />
      </div>
      <div className="glass-surface h-36 animate-pulse rounded-3xl" />
      <div className="glass-surface-subtle h-24 animate-pulse rounded-3xl" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="glass-surface h-80 animate-pulse rounded-3xl p-4"
          />
        ))}
      </div>
      <span className="sr-only">Loading travel offers...</span>
    </div>
  );
}
