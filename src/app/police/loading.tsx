/* Squelette de chargement : affiché tout de suite au clic, remplacé dès que la page est prête. */
export default function Loading() {
  return (
    <div aria-busy className="space-y-4">
      <div className="skeleton h-7 w-56 rounded-md" />
      <div className="skeleton h-64 rounded-[var(--radius-lg)]" />
    </div>
  );
}
