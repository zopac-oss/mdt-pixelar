/* Squelette de chargement : n'apparaît qu'après un court délai, pour ne pas clignoter sur une page rapide. */
export default function Loading() {
  return (
    <div aria-busy className="loading-enter space-y-4">
      <div className="skeleton h-7 w-56 rounded-md" />
      <div className="skeleton h-64 rounded-[var(--radius-lg)]" />
    </div>
  );
}
