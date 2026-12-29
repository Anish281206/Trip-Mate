export default function HomeLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Tripmate"
      className="space-y-8 sm:space-y-12"
    >
      <div className="glass-surface h-72 animate-pulse rounded-[2rem] p-8" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="glass-surface h-76 animate-pulse rounded-3xl p-4"
          />
        ))}
      </div>
      <span className="sr-only">Loading homepage recommendations...</span>
    </div>
  );
}
