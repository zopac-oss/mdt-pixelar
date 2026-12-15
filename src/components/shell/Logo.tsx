/** Marque du MDT : un carré bleu « PX ». */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
      className="grid shrink-0 place-items-center rounded-lg bg-accent font-bold tracking-tight text-white"
    >
      PX
    </span>
  );
}
