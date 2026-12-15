export default function Loading() {
  return (
    <div aria-busy className="space-y-4">
      <div className="h-7 w-56 animate-pulse rounded-md bg-raised" />
      <div className="h-64 animate-pulse rounded-[var(--radius-lg)] bg-panel" />
    </div>
  );
}
