"use client";

/* Dessin d'une diapositive en SVG : fond, éléments, et cadre de sélection dans l'éditeur. */
import { forwardRef, type PointerEventHandler, type DragEventHandler, type MouseEventHandler } from "react";
import { H, W, type PlanItem, type Slide } from "./types";

/** Contour sombre sous le texte : lisible sur n'importe quelle photo. */
const OUTLINE = { stroke: "#070d1a", strokeWidth: 6, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };

export const isBox = (t: PlanItem["type"]) => t === "icon" || t === "text" || t === "rect" || t === "ellipse";

export function penBox(it: PlanItem) {
  const p = it.points ?? [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    minX = Math.min(minX, p[i]); maxX = Math.max(maxX, p[i]);
    minY = Math.min(minY, p[i + 1]); maxY = Math.max(maxY, p[i + 1]);
  }
  return { x: it.x + minX, y: it.y + minY, w: maxX - minX, h: maxY - minY };
}

function Label({ x, y, text, color, size = 28 }: { x: number; y: number; text?: string; color: string; size?: number }) {
  if (!text) return null;
  return (
    <text x={x} y={y} fontSize={size} fontWeight={600} fill={color} textAnchor="middle" dominantBaseline="hanging" {...OUTLINE} style={{ pointerEvents: "none" }}>
      {text}
    </text>
  );
}

function Item({ it }: { it: PlanItem }) {
  const sw = it.stroke ?? 4;
  const cx = it.x + it.w / 2;
  const cy = it.y + it.h / 2;
  const rot = it.rot ? `rotate(${it.rot} ${cx} ${cy})` : undefined;
  switch (it.type) {
    case "icon":
      return (
        <g data-item={it.id} transform={rot} style={{ cursor: "inherit" }}>
          <rect x={it.x} y={it.y} width={it.w} height={it.h} fill="transparent" />
          <text x={cx} y={cy} fontSize={Math.min(it.w, it.h) * 0.82} textAnchor="middle" dominantBaseline="central" style={{ pointerEvents: "none" }}>
            {it.emoji}
          </text>
          <Label x={cx} y={it.y + it.h + 4} text={it.label} color={it.color} />
        </g>
      );
    case "text":
      return (
        <g data-item={it.id} transform={rot}>
          <foreignObject x={it.x} y={it.y} width={Math.max(it.w, 20)} height={Math.max(it.h, 20)} style={{ overflow: "visible" }}>
            <div
              style={{
                color: it.color,
                fontSize: it.size ?? 30,
                fontWeight: 650,
                lineHeight: 1.2,
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                minHeight: "100%",
                padding: it.fill ? "6px 10px" : 0,
                borderRadius: 8,
                background: it.fill ? "rgba(7,13,26,0.78)" : "transparent",
                textShadow: it.fill ? undefined : "0 0 4px #070d1a, 0 0 4px #070d1a, 0 0 2px #070d1a",
              }}
            >
              {it.label || "Texte"}
            </div>
          </foreignObject>
        </g>
      );
    case "rect":
    case "ellipse": {
      const fill = it.fill ? it.color : "transparent";
      const shape =
        it.type === "rect" ? (
          <rect x={it.x} y={it.y} width={it.w} height={it.h} rx={6} fill={fill} fillOpacity={it.fill ? 0.18 : 1} stroke={it.color} strokeWidth={sw} />
        ) : (
          <ellipse cx={cx} cy={cy} rx={it.w / 2} ry={it.h / 2} fill={fill} fillOpacity={it.fill ? 0.18 : 1} stroke={it.color} strokeWidth={sw} strokeDasharray={it.fill ? `${sw * 3} ${sw * 2}` : undefined} />
        );
      return (
        <g data-item={it.id} transform={rot}>
          {shape}
          <Label x={cx} y={it.y + it.h + sw + 4} text={it.label} color={it.color} />
        </g>
      );
    }
    case "line":
    case "arrow": {
      const x2 = it.x + it.w;
      const y2 = it.y + it.h;
      const a = Math.atan2(it.h, it.w);
      const L = Math.max(22, sw * 4.5);
      const head = `${x2},${y2} ${x2 - L * Math.cos(a - 0.45)},${y2 - L * Math.sin(a - 0.45)} ${x2 - L * Math.cos(a + 0.45)},${y2 - L * Math.sin(a + 0.45)}`;
      // La ligne s'arrête à la base de la pointe
      const end = it.type === "arrow" ? { x: x2 - L * 0.8 * Math.cos(a), y: y2 - L * 0.8 * Math.sin(a) } : { x: x2, y: y2 };
      return (
        <g data-item={it.id}>
          <line x1={it.x} y1={it.y} x2={x2} y2={y2} stroke="transparent" strokeWidth={Math.max(28, sw + 20)} />
          <line x1={it.x} y1={it.y} x2={end.x} y2={end.y} stroke={it.color} strokeWidth={sw} strokeLinecap="round" />
          {it.type === "arrow" && <polygon points={head} fill={it.color} stroke={it.color} strokeWidth={2} strokeLinejoin="round" />}
          <Label x={it.x + it.w / 2} y={it.y + it.h / 2 + sw + 6} text={it.label} color={it.color} />
        </g>
      );
    }
    case "pen": {
      const pts = it.points ?? [];
      const d = pts.reduce((s, v, i) => s + (i % 2 ? `,${v} ` : `${v}`), "");
      const b = penBox(it);
      return (
        <g data-item={it.id}>
          <polyline transform={`translate(${it.x} ${it.y})`} points={d} fill="none" stroke="transparent" strokeWidth={Math.max(24, sw + 16)} strokeLinecap="round" strokeLinejoin="round" />
          <polyline transform={`translate(${it.x} ${it.y})`} points={d} fill="none" stroke={it.color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Label x={b.x + b.w / 2} y={b.y + b.h + 6} text={it.label} color={it.color} />
        </g>
      );
    }
  }
}

const HANDLE = 26;

function Selection({ it }: { it: PlanItem }) {
  const dash = { fill: "none", stroke: "#5b9cff", strokeWidth: 3, strokeDasharray: "10 7", style: { pointerEvents: "none" as const } };
  const handle = (name: string, x: number, y: number, round = false) => (
    <g data-handle={name} style={{ cursor: name === "rot" ? "grab" : "nwse-resize" }}>
      <circle cx={x} cy={y} r={HANDLE} fill="transparent" />
      {round ? (
        <circle cx={x} cy={y} r={HANDLE / 2} fill="#5b9cff" stroke="#fff" strokeWidth={3} />
      ) : (
        <rect x={x - HANDLE / 2} y={y - HANDLE / 2} width={HANDLE} height={HANDLE} rx={4} fill="#5b9cff" stroke="#fff" strokeWidth={3} />
      )}
    </g>
  );
  if (it.type === "line" || it.type === "arrow") {
    return (
      <g>
        {handle("p1", it.x, it.y, true)}
        {handle("p2", it.x + it.w, it.y + it.h, true)}
      </g>
    );
  }
  if (it.type === "pen") {
    const b = penBox(it);
    return <rect x={b.x - 10} y={b.y - 10} width={b.w + 20} height={b.h + 20} rx={8} {...dash} />;
  }
  const cx = it.x + it.w / 2;
  const cy = it.y + it.h / 2;
  return (
    <g transform={it.rot ? `rotate(${it.rot} ${cx} ${cy})` : undefined}>
      <rect x={it.x - 6} y={it.y - 6} width={it.w + 12} height={it.h + 12} rx={8} {...dash} />
      <line x1={cx} y1={it.y - 6} x2={cx} y2={it.y - 50} stroke="#5b9cff" strokeWidth={3} style={{ pointerEvents: "none" }} />
      {handle("rot", cx, it.y - 56, true)}
      {handle("se", it.x + it.w + 6, it.y + it.h + 6)}
    </g>
  );
}

type Props = {
  slide: Slide;
  selected?: PlanItem | null;
  cursor?: string;
  onPointerDown?: PointerEventHandler<SVGSVGElement>;
  onPointerMove?: PointerEventHandler<SVGSVGElement>;
  onPointerUp?: PointerEventHandler<SVGSVGElement>;
  onDoubleClick?: MouseEventHandler<SVGSVGElement>;
  onDragOver?: DragEventHandler<SVGSVGElement>;
  onDrop?: DragEventHandler<SVGSVGElement>;
  className?: string;
};

/** Diapositive dessinée dans un repère W × H, qui s'adapte à la largeur disponible. */
export const SlideView = forwardRef<SVGSVGElement, Props>(function SlideView({ slide, selected, cursor, className, ...events }, ref) {
  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      className={className}
      style={{ touchAction: "none", cursor, userSelect: "none", fontFamily: "var(--font-geist-sans), system-ui, sans-serif" }}
      onPointerDown={events.onPointerDown}
      onPointerMove={events.onPointerMove}
      onPointerUp={events.onPointerUp}
      onPointerCancel={events.onPointerUp}
      onDoubleClick={events.onDoubleClick}
      onDragOver={events.onDragOver}
      onDrop={events.onDrop}
    >
      <defs>
        <pattern id="plan-grid" width={80} height={80} patternUnits="userSpaceOnUse">
          <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#1c2a47" strokeWidth={1.5} />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="#0c1428" />
      {slide.bg ? <image href={slide.bg} x={0} y={0} width={W} height={H} preserveAspectRatio="xMidYMid meet" /> : <rect width={W} height={H} fill="url(#plan-grid)" />}
      {slide.items.map((it) => (
        <Item key={it.id} it={it} />
      ))}
      {selected && <Selection it={selected} />}
    </svg>
  );
});
