"use client";

import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";

/* Carte de GTA V (tuiles officielles) : vue satellite en relief ou plan.
   Repère : 256 × 384 au zoom 0 (la carte est plus haute que large), y vers le bas en négatif. */
const TILES = {
  satellite: "https://s.rsg.sc/sc/images/games/GTAV/map/render/{z}/{x}/{y}.jpg",
  atlas: "https://s.rsg.sc/sc/images/games/GTAV/map/game/{z}/{x}/{y}.jpg",
};
export const MAP_BOUNDS: [[number, number], [number, number]] = [[-384, 0], [0, 256]];

export type MapZone = { id: string; color: string; label: string; points: [number, number][] };

export function GtaMap({ zones, draft, draftColor, drawing, onPoint }: { zones: MapZone[]; draft: [number, number][]; draftColor: string; drawing: boolean; onPoint: (p: [number, number]) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [L, setL] = useState<typeof Leaflet | null>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const zoneLayer = useRef<Leaflet.LayerGroup | null>(null);
  const draftLayer = useRef<Leaflet.LayerGroup | null>(null);
  const tiles = useRef<Leaflet.TileLayer | null>(null);
  const [style, setStyle] = useState<keyof typeof TILES>("satellite");
  const pick = useRef(onPoint);
  const draws = useRef(drawing);
  useEffect(() => {
    pick.current = onPoint;
    draws.current = drawing;
  });

  // Leaflet ne se charge que dans le navigateur
  useEffect(() => {
    let alive = true;
    import("leaflet").then((mod) => alive && setL(mod.default ?? mod));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!L || !box.current || map.current) return;
    const m = L.map(box.current, { crs: L.CRS.Simple, minZoom: 1, maxZoom: 8, zoomSnap: 0.5, attributionControl: false, maxBounds: [[-450, -60], [60, 320]], maxBoundsViscosity: 0.8 });
    m.fitBounds(MAP_BOUNDS, { padding: [10, 10] });
    zoneLayer.current = L.layerGroup().addTo(m);
    draftLayer.current = L.layerGroup().addTo(m);
    m.on("click", (e: Leaflet.LeafletMouseEvent) => {
      if (draws.current) pick.current([Math.round(e.latlng.lat * 100) / 100, Math.round(e.latlng.lng * 100) / 100]);
    });
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, [L]);

  useEffect(() => {
    if (!L || !map.current) return;
    tiles.current?.remove();
    tiles.current = L.tileLayer(TILES[style], { zoomOffset: 1, maxNativeZoom: 6, maxZoom: 8, noWrap: true, bounds: MAP_BOUNDS, tileSize: 256 }).addTo(map.current);
    tiles.current.bringToBack();
  }, [L, style]);

  useEffect(() => {
    if (!L || !zoneLayer.current) return;
    zoneLayer.current.clearLayers();
    for (const z of zones) {
      L.polygon(z.points, { color: z.color, weight: 2, fillOpacity: 0.3 }).bindTooltip(z.label, { sticky: true }).addTo(zoneLayer.current);
    }
  }, [L, zones]);

  useEffect(() => {
    if (!L || !draftLayer.current) return;
    draftLayer.current.clearLayers();
    if (!draft.length) return;
    L.polygon(draft, { color: draftColor, weight: 2, dashArray: "6 4", fillOpacity: 0.2 }).addTo(draftLayer.current);
    for (const p of draft) L.circleMarker(p, { radius: 5, color: "#000", weight: 1, fillColor: draftColor, fillOpacity: 1 }).addTo(draftLayer.current);
  }, [L, draft, draftColor]);

  useEffect(() => {
    if (box.current) box.current.style.cursor = drawing ? "crosshair" : "";
  }, [drawing]);

  return (
    <div className="relative h-full min-h-[50dvh] overflow-hidden rounded-[var(--radius)]">
      <div ref={box} className="gta-map absolute inset-0" />
      <div className="absolute top-3 right-3 z-[500] flex overflow-hidden rounded-md border border-line-strong bg-panel text-[12.5px]">
        {(["satellite", "atlas"] as const).map((s) => (
          <button key={s} type="button" onClick={() => setStyle(s)} aria-pressed={style === s} className="px-3 py-1.5 text-text-2 hover:bg-hover aria-pressed:bg-accent-soft aria-pressed:text-text">
            {s === "satellite" ? "Satellite 3D" : "Atlas"}
          </button>
        ))}
      </div>
      {!L && <p className="absolute inset-0 grid place-items-center text-[13px] text-text-3">Chargement de la carte…</p>}
    </div>
  );
}
