"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { Circle, Diamond, Hexagon, Layers, Pentagon, Plus, Spline, Square, Star, Trash2, Triangle, X } from "lucide-react";
import { SHAPES, makeShape, type ShapeId } from "./shapes";

const SHAPE_ICON = { free: Spline, rect: Square, circle: Circle, triangle: Triangle, diamond: Diamond, pentagon: Pentagon, hexagon: Hexagon, star: Star } as const;
import { Modal } from "@/components/Modal";
import { ConfirmSubmit } from "@/components/ConfirmAction";
import type { GroupRecord, GroupZone } from "@/lib/data/types";
import { removeZone, saveGroup, saveZone, deleteGroup, type GroupState } from "./actions";
import { GroupForm, field } from "./GroupForms";

// La carte GTA V (Leaflet) ne tourne que dans le navigateur
const GtaMap = dynamic(() => import("./GtaMap").then((m) => m.GtaMap), { ssr: false, loading: () => <div className="grid h-full min-h-[60vh] place-items-center text-[13px] text-text-3">Chargement de la carte…</div> });

const plural = (n: number) => `${n} zone${n > 1 ? "s" : ""}`;

/** Gestion des gangs (fenêtre ouverte par « Gangs ») : créer, modifier, supprimer. */
function GangManager({ groups, count, canDelete }: { groups: GroupRecord[]; count: (id: string) => number; canDelete: boolean }) {
  const [state, action] = useActionState<GroupState, FormData>(saveGroup, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <>
      <form ref={ref} action={action}>
        <p className="mb-1.5 text-[12px] font-medium tracking-wide text-text-2 uppercase">Nouveau gang</p>
        <div className="flex items-center gap-2">
          <input name="name" required placeholder="Nom du gang" aria-label="Nom du gang" className={field} />
          <label className="flex items-center gap-1.5 text-[12.5px] text-text-2">
            Couleur
            <input type="color" name="color" defaultValue="#ef4444" className="h-10 w-12 cursor-pointer rounded-md border border-line bg-raised p-1" />
          </label>
          <button type="submit" className="btn btn-primary h-10">Créer</button>
        </div>
        {state.error && <p className="mt-2 text-[12.5px] text-danger">{state.error}</p>}
      </form>
      <ul className="scroll-thin mt-4 max-h-[30vh] lg:max-h-[52vh] divide-y divide-line overflow-y-auto rounded-[var(--radius)] border border-line">
        {groups.map((g) => (
          <li key={g.id} className="flex items-center gap-3 px-3 py-2">
            <span aria-hidden className="size-3.5 shrink-0 rounded-sm ring-1 ring-white/15" style={{ background: g.color }} />
            <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{g.name}</span>
            <span className="tabular text-[12px] text-text-3">{plural(count(g.id))}</span>
            <GroupForm group={g} />
            {canDelete && (
              <form action={deleteGroup}>
                <input type="hidden" name="group" value={g.id} />
                <ConfirmSubmit ask={`Supprimer ${g.name} et ses zones ?`} label={`Supprimer ${g.name}`} className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-danger">
                  <Trash2 aria-hidden className="size-4" />
                </ConfirmSubmit>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/** Carte de territoire : légende des gangs, zones dessinées (polygones), ajout d'une zone point par point. */
export function GroupMap({ groups, zones: all, initial, canDelete }: { groups: GroupRecord[]; zones: GroupZone[]; initial?: string; canDelete: boolean }) {
  // Seules les zones tracées sur la carte GTA V (les anciennes étaient sur le plan dessiné)
  const zones = useMemo(() => all.filter((z) => z.map === "gta"), [all]);
  const [filter, setFilter] = useState(initial ?? "");
  const [drawing, setDrawing] = useState(false);
  const [points, setPoints] = useState<[number, number][]>([]);
  const [shape, setShape] = useState<ShapeId>("free");
  const [anchor, setAnchor] = useState<[number, number] | null>(null);
  // Un clic place un coin (forme libre) ; pour une forme, le 1er clic est le centre, le 2e fixe la taille
  const place = (p: [number, number]) => {
    if (shape === "free") return setPoints((list) => [...list, p]);
    if (!anchor) {
      setAnchor(p);
      setPoints([p]);
      return;
    }
    setPoints(makeShape(shape, anchor, p));
    setAnchor(null);
  };
  const [gang, setGang] = useState(initial ?? "");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<GroupState>({});
  const [pending, start] = useTransition();

  const byId = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);
  const count = (id: string) => zones.filter((z) => z.groupId === id).length;
  const shown = zones.filter((z) => byId.has(z.groupId) && (!filter || z.groupId === filter));

  const cancel = () => {
    setDrawing(false);
    setPoints([]);
    setAnchor(null);
    setName("");
  };
  const finish = () =>
    start(async () => {
      const res = await saveZone(gang, points, name);
      setMsg(res);
      if (res.ok) cancel();
    });

  const drawColor = byId.get(gang)?.color ?? "#ffffff";

  return (
    <div className="grid gap-4 lg:h-[calc(100dvh-112px)] lg:grid-cols-[290px_minmax(0,1fr)]">
      <aside className="card order-2 flex max-h-[80vh] min-h-0 flex-col overflow-hidden lg:order-none lg:max-h-none">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <h2 className="flex-1 text-[15px] font-semibold">Metropolitan Division</h2>
          <Modal title="Gestion des gangs (INV)" width={560} triggerClass="btn btn-ghost h-8 px-3 text-[12.5px]" trigger={<><Layers aria-hidden className="size-3.5" /> Gangs</>}>
            <GangManager groups={groups} count={count} canDelete={canDelete} />
          </Modal>
        </div>
        <div className="px-4 py-3">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filtrer par gang" className={field}>
            <option value="">Tous les gangs</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <p className="px-4 text-[11.5px] font-semibold tracking-wide text-text-3 uppercase">Légende</p>
        <ul className="scroll-thin mt-1.5 min-h-0 flex-1 overflow-y-auto px-2">
          {groups.map((g) => (
            <li key={g.id}>
              <button type="button" onClick={() => setFilter(filter === g.id ? "" : g.id)} aria-pressed={filter === g.id} className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-[12.5px] hover:bg-hover aria-pressed:bg-raised">
                <span aria-hidden className="size-2.5 shrink-0 rounded-sm ring-1 ring-white/15" style={{ background: g.color }} />
                <span className="min-w-0 flex-1 truncate">{g.name}</span>
                <span className="tabular text-[11.5px] text-text-3">{plural(count(g.id))}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="border-t border-line px-4 py-3">
          <p className="text-[11.5px] font-semibold tracking-wide text-text-3 uppercase">Zones ({shown.length})</p>
          {shown.length ? (
            <ul className="scroll-thin mt-2 max-h-40 space-y-1 overflow-y-auto">
              {shown.map((z) => {
                const g = byId.get(z.groupId)!;
                return (
                  <li key={z.id} className="flex items-center gap-2 text-[12.5px]">
                    <span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: g.color }} />
                    <span className="min-w-0 flex-1 truncate">{z.name ?? g.name}</span>
                    {canDelete && (
                      <form action={removeZone}>
                        <input type="hidden" name="zone" value={z.id} />
                        <ConfirmSubmit ask="Supprimer la zone ?" label="Supprimer la zone" className="grid size-6 place-items-center rounded text-text-3 hover:bg-hover hover:text-danger">
                          <X aria-hidden className="size-3.5" />
                        </ConfirmSubmit>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-[12.5px] text-text-3">Aucune zone</p>
          )}
          {drawing ? (
            <div className="mt-3 space-y-2 rounded-[var(--radius)] border border-accent bg-accent-soft p-3">
              <div role="radiogroup" aria-label="Forme de la zone" className="grid grid-cols-4 gap-1">
                {SHAPES.map((s) => {
                  const Icon = SHAPE_ICON[s.id];
                  return (
                    <button key={s.id} type="button" role="radio" aria-checked={shape === s.id} title={s.label} aria-label={s.label}
                      onClick={() => { setShape(s.id); setPoints([]); setAnchor(null); }}
                      className="grid h-9 place-items-center rounded-md border border-line bg-panel text-text-2 transition-colors duration-150 hover:text-text aria-checked:border-accent aria-checked:bg-accent-soft aria-checked:text-text">
                      <Icon aria-hidden className="size-4" />
                    </button>
                  );
                })}
              </div>
              <p className="text-[12.5px] text-text-2">
                {shape === "free"
                  ? `Cliquez sur la carte pour placer les coins de la zone (${points.length} point${points.length > 1 ? "s" : ""}).`
                  : shape === "rect"
                    ? anchor ? "Cliquez le coin opposé." : "Cliquez un premier coin du rectangle."
                    : anchor ? "Cliquez pour fixer la taille." : `Cliquez le centre du ${SHAPES.find((s) => s.id === shape)!.label.toLowerCase()}.`}
              </p>
              <select value={gang} onChange={(e) => setGang(e.target.value)} aria-label="Gang de la zone" className={field}>
                <option value="">— Choisir le gang —</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom de la zone (facultatif)" aria-label="Nom de la zone" className={field} />
              <div className="flex gap-2">
                <button type="button" onClick={cancel} className="btn btn-ghost h-9 flex-1 justify-center">Annuler</button>
                <button type="button" onClick={() => { setAnchor(null); setPoints((p) => (shape === "free" ? p.slice(0, -1) : [])); }} disabled={!points.length} className="btn btn-ghost h-9 px-3 disabled:opacity-50">Retour</button>
                <button type="button" onClick={finish} disabled={pending || !gang || points.length < 3} className="btn btn-primary h-9 flex-1 justify-center disabled:opacity-50">Terminer</button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => { setDrawing(true); setMsg({}); }} className="btn btn-ghost mt-3 w-full justify-center">
              <Plus aria-hidden className="size-4" /> Ajouter une zone
            </button>
          )}
          {msg.error && <p className="mt-2 text-[12.5px] text-danger">{msg.error}</p>}
          {msg.ok && <p className="mt-2 text-[12.5px] text-ok">{msg.ok}</p>}
        </div>
      </aside>

      <div className="card order-1 h-[65dvh] overflow-hidden p-1.5 lg:order-none lg:h-auto">
        <GtaMap
          zones={shown.map((z) => {
            const g = byId.get(z.groupId)!;
            return { id: z.id, color: g.color, label: z.name ? `${z.name} · ${g.name}` : g.name, points: z.points };
          })}
          draft={points}
          draftColor={drawColor}
          drawing={drawing}
          onPoint={place}
        />
      </div>
    </div>
  );
}
