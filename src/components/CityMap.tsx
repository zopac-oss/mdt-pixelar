import type { ReactNode } from "react";

/** Quartiers schématiques (coordonnées sur 100 × 130). */
export const DISTRICTS: { name: string; x: number; y: number; w: number; h: number }[] = [
  { name: "Paleto Bay", x: 30, y: 6, w: 26, h: 12 },
  { name: "Sandy Shores", x: 44, y: 28, w: 30, h: 16 },
  { name: "Vinewood", x: 42, y: 62, w: 26, h: 12 },
  { name: "Rockford Hills", x: 22, y: 70, w: 20, h: 12 },
  { name: "Del Perro", x: 10, y: 84, w: 18, h: 12 },
  { name: "Legion Square", x: 40, y: 82, w: 20, h: 12 },
  { name: "Vespucci Beach", x: 14, y: 98, w: 22, h: 12 },
  { name: "Grove Street", x: 48, y: 98, w: 18, h: 12 },
  { name: "La Mesa", x: 66, y: 86, w: 18, h: 12 },
  { name: "Port de Los Santos", x: 44, y: 112, w: 30, h: 11 },
];

/**
 * Carte stylisée de la ville. `tint` colore des quartiers (territoires),
 * `children` dessine par-dessus (unités, repères) dans le même repère.
 */
export function CityMap({ tint = {}, children, label }: { tint?: Record<string, string>; children?: ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 100 130" role="img" aria-label={label} className="h-full w-full">
      <defs>
        <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M5 0H0V5" fill="none" stroke="var(--line)" strokeWidth="0.2" />
        </pattern>
      </defs>
      <rect width="100" height="130" fill="#1c2b47" />
      <path
        d="M28 2 C46 0 62 4 70 14 C82 26 86 44 80 58 C76 70 90 80 88 96 C86 110 80 124 64 127 C46 130 24 124 10 112 C2 104 4 90 8 82 C14 70 18 60 20 46 C22 30 16 10 28 2Z"
        fill="var(--panel)"
        stroke="var(--line-strong)"
        strokeWidth="0.4"
      />
      <rect width="100" height="130" fill="url(#grid)" opacity="0.6" />
      {DISTRICTS.map((d) => {
        const color = tint[d.name];
        return (
          <g key={d.name}>
            <rect
              x={d.x}
              y={d.y}
              width={d.w}
              height={d.h}
              rx="2"
              fill={color ?? "var(--raised)"}
              fillOpacity={color ? 0.28 : 1}
              stroke={color ?? "var(--line-strong)"}
              strokeWidth="0.35"
            />
            <text x={d.x + d.w / 2} y={d.y + d.h / 2 + 1.2} textAnchor="middle" fontSize="3" fill={color ? "var(--text)" : "var(--text-3)"} style={{ fontFamily: "var(--font-sans)" }}>
              {d.name}
            </text>
          </g>
        );
      })}
      {children}
    </svg>
  );
}
