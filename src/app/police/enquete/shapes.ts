/** Formes toutes faites pour délimiter une zone sur la carte GTA V (repère : lat de -384 à 0, lng de 0 à 256). */
export const SHAPES = [
  { id: "free", label: "Libre" },
  { id: "rect", label: "Rectangle" },
  { id: "circle", label: "Cercle" },
  { id: "triangle", label: "Triangle" },
  { id: "diamond", label: "Losange" },
  { id: "pentagon", label: "Pentagone" },
  { id: "hexagon", label: "Hexagone" },
  { id: "star", label: "Étoile" },
] as const;
export type ShapeId = (typeof SHAPES)[number]["id"];

const clamp = ([lat, lng]: [number, number]): [number, number] => [
  Math.round(Math.min(0, Math.max(-384, lat)) * 100) / 100,
  Math.round(Math.min(256, Math.max(0, lng)) * 100) / 100,
];

function regular(c: [number, number], r: number, n: number, inner?: number): [number, number][] {
  const pts: [number, number][] = [];
  const steps = inner ? n * 2 : n;
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const rr = inner && i % 2 ? r * inner : r;
    pts.push(clamp([c[0] + rr * Math.cos(t), c[1] + rr * Math.sin(t)]));
  }
  return pts;
}

/** Points de la forme : le premier clic est le centre (ou un coin pour le rectangle), le second fixe la taille. */
export function makeShape(shape: Exclude<ShapeId, "free">, a: [number, number], b: [number, number]): [number, number][] {
  if (shape === "rect") return [clamp(a), clamp([a[0], b[1]]), clamp(b), clamp([b[0], a[1]])];
  const r = Math.max(0.5, Math.hypot(b[0] - a[0], b[1] - a[1]));
  if (shape === "circle") return regular(a, r, 32);
  if (shape === "triangle") return regular(a, r, 3);
  if (shape === "diamond") return regular(a, r, 4);
  if (shape === "pentagon") return regular(a, r, 5);
  if (shape === "hexagon") return regular(a, r, 6);
  return regular(a, r, 5, 0.45);
}
