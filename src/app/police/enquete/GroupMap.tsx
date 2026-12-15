"use client";

import { useActionState, useState } from "react";
import { X } from "lucide-react";
import { CityMap, DISTRICTS } from "@/components/CityMap";
import { FormMessage, Select, SubmitButton } from "@/components/form";
import { PLACE_KINDS, type GroupPlace } from "@/lib/data/types";
import { addPlace, removePlace, type GroupState } from "./actions";

type G = { id: string; name: string; color: string; zone?: string };

/** Lettre affichée dans le repère, selon le type de lieu. */
const LETTER: Record<string, string> = { QG: "Q", "Point de deal": "D", Laboratoire: "L", Planque: "P", Rassemblement: "R", Autre: "•" };

export function GroupMap({ groups, places, names }: { groups: G[]; places: GroupPlace[]; names: Record<string, string> }) {
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const [filter, setFilter] = useState<string>("");
  const [state, action] = useActionState<GroupState, FormData>(addPlace, {});
  // Après un ajout réussi, on efface le point choisi.
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state.ok) setPoint(null);
  }

  const byId = new Map(groups.map((g) => [g.id, g]));
  const shown = places.filter((p) => byId.has(p.groupId) && (!filter || p.groupId === filter));
  const tint = Object.fromEntries(groups.filter((g) => g.zone && (!filter || g.id === filter)).map((g) => [g.zone!, g.color]));

  function pick(e: React.MouseEvent<HTMLDivElement>) {
    const svg = e.currentTarget.querySelector("svg");
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(ctm.inverse());
    if (p.x < 0 || p.x > 100 || p.y < 0 || p.y > 130) return;
    setPoint({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setFilter("")} aria-pressed={!filter} className="h-8 rounded-md px-3 text-[13px] text-text-2 hover:bg-hover aria-pressed:bg-raised aria-pressed:font-medium aria-pressed:text-text">
            Tous
          </button>
          {groups.map((g) => (
            <button key={g.id} type="button" onClick={() => setFilter(g.id)} aria-pressed={filter === g.id} className="flex h-8 items-center gap-2 rounded-md px-3 text-[13px] text-text-2 hover:bg-hover aria-pressed:bg-raised aria-pressed:font-medium aria-pressed:text-text">
              <span className="size-2.5 rounded-full" style={{ background: g.color }} />
              {g.name}
            </button>
          ))}
        </div>
        <div onClick={pick} className="h-[min(72vh,760px)] cursor-crosshair overflow-hidden rounded-[var(--radius-lg)] border border-line bg-panel p-3">
          <CityMap tint={tint} label="Carte des groupuscules">
            {shown.map((p) => {
              const g = byId.get(p.groupId)!;
              return (
                <g key={p.id}>
                  <title>{`${g.name} · ${p.kind}${p.note ? ` · ${p.note}` : ""}`}</title>
                  <circle cx={p.x} cy={p.y} r="2.6" fill={g.color} fillOpacity="0.22" />
                  <circle cx={p.x} cy={p.y} r="1.6" fill={g.color} stroke="#0c1a26" strokeWidth="0.3" />
                  <text x={p.x} y={p.y + 0.75} textAnchor="middle" fontSize="2" fontWeight="700" fill="#0c1a26" style={{ fontFamily: "var(--font-sans)" }}>
                    {LETTER[p.kind]}
                  </text>
                </g>
              );
            })}
            {point && (
              <g>
                <circle cx={point.x} cy={point.y} r="2.4" fill="none" stroke="var(--text)" strokeWidth="0.4" strokeDasharray="0.8 0.6" />
                <circle cx={point.x} cy={point.y} r="0.6" fill="var(--text)" />
              </g>
            )}
          </CityMap>
        </div>
        <p className="text-[12.5px] text-text-3">
          Q : QG · D : point de deal · L : laboratoire · P : planque · R : rassemblement. Survolez un repère pour le détail.
        </p>
      </div>

      <div className="space-y-5">
        <section className="rounded-[var(--radius-lg)] border border-line bg-panel p-5">
          <h2 className="text-[14.5px] font-semibold">Ajouter un lieu</h2>
          <p className="mt-0.5 text-[12.5px] text-text-3">{point ? "Point choisi. Précisez le lieu, puis ajoutez-le." : "Cliquez sur la carte, ou choisissez un quartier."}</p>
          {groups.length ? (
            <form action={action} className="mt-4 space-y-3">
              <input type="hidden" name="x" value={point?.x ?? ""} />
              <input type="hidden" name="y" value={point?.y ?? ""} />
              <Select
                label="Quartier"
                allowEmpty
                placeholder={point ? "Point sur la carte" : "Choisir…"}
                value=""
                onChange={(e) => {
                  const d = DISTRICTS.find((x) => x.name === e.target.value);
                  if (d) setPoint({ x: d.x + d.w / 2, y: d.y + d.h / 2 });
                }}
                options={DISTRICTS.map((d) => d.name)}
              />
              <label className="block space-y-1.5">
                <span className="block text-[13px] font-medium text-text-2">Groupuscule</span>
                <select name="group" required defaultValue={filter} key={filter} className="h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent">
                  <option value="" disabled>Choisir…</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </label>
              <Select label="Type de lieu" name="kind" required defaultValue="" options={[...PLACE_KINDS]} />
              <label className="block space-y-1.5">
                <span className="block text-[13px] font-medium text-text-2">Note</span>
                <input name="note" placeholder="Facultatif : adresse, horaires, véhicules…" className="h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent" />
              </label>
              <FormMessage state={state} />
              <SubmitButton>Ajouter sur la carte</SubmitButton>
            </form>
          ) : (
            <p className="mt-3 text-[13px] text-text-2">Créez d&apos;abord un groupuscule dans la page Groupuscules.</p>
          )}
        </section>

        <section className="rounded-[var(--radius-lg)] border border-line bg-panel">
          <h2 className="border-b border-line px-5 py-3.5 text-[14.5px] font-semibold">Lieux repérés <span className="tabular text-[12.5px] font-normal text-text-3">{shown.length}</span></h2>
          {shown.length ? (
            <ul className="max-h-[420px] divide-y divide-line overflow-y-auto">
              {shown.map((p) => {
                const g = byId.get(p.groupId)!;
                return (
                  <li key={p.id} className="flex items-start gap-3 px-5 py-3">
                    <span className="mt-1 size-2.5 shrink-0 rounded-full" style={{ background: g.color }} />
                    <span className="min-w-0 flex-1 text-[13.5px]">
                      <span className="font-medium">{p.kind}</span> · {g.name}
                      {p.note && <span className="block text-[12.5px] text-text-2">{p.note}</span>}
                      <span className="block text-[12px] text-text-3">par {names[p.by] ?? p.by}</span>
                    </span>
                    <form action={removePlace}>
                      <input type="hidden" name="place" value={p.id} />
                      <button type="submit" className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text" aria-label="Retirer ce lieu">
                        <X aria-hidden className="size-3.5" />
                      </button>
                    </form>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-5 py-6 text-center text-[13px] text-text-3">Aucun lieu repéré.</p>
          )}
        </section>
      </div>
    </div>
  );
}
