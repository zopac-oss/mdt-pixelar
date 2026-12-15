/** Marque Pixelar : un « P » dessiné en pixels, or d'insigne sur marine. */
const P = ["1110", "1001", "1110", "1000", "1000"];

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
      <rect width="32" height="32" rx="5" fill="var(--raised)" stroke="var(--line-strong)" />
      {P.flatMap((row, y) =>
        [...row].map((on, x) =>
          on === "1" ? <rect key={`${x}-${y}`} x={9 + x * 4} y={6 + y * 4} width="3.4" height="3.4" fill="var(--accent)" /> : null,
        ),
      )}
      <rect x="21" y="22" width="3.4" height="3.4" fill="var(--accent)" opacity="0.45" />
    </svg>
  );
}
