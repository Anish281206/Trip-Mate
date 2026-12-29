export default function PlannerLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading AI Planner"
      className="flex h-[calc(100dvh-11.5rem)] min-h-[520px] gap-4"
    >
      <div className="glass-surface hidden w-68 animate-pulse rounded-3xl md:block" />
      <div className="glass-surface flex-1 animate-pulse rounded-3xl" />
      <span className="sr-only">Loading AI Trip Planner...</span>
    </div>
  );
}
