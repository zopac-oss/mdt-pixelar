"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Plus, Search, X } from "lucide-react";
import { Avatar, Badge } from "@/components/ui";
import { FormMessage } from "@/components/form";
import { cn } from "@/lib/cn";
import { setDecision, setOpinion, type CeremonyState } from "../actions";
import { DECISIONS, NEEDS_GRADE, OPINIONS, progress, toneOf, type Ceremony, type CeremonyAgent } from "../types";

type Edit = { kind: "opinion"; agent: CeremonyAgent } | { kind: "decision"; agent: CeremonyAgent };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const name = (a: CeremonyAgent) => `${a.firstName} ${a.lastName}`;

const DOT: Record<string, string> = { ok: "bg-ok", warn: "bg-warn", danger: "bg-danger", accent: "bg-accent", neutral: "bg-text-3" };

/** Tableau à double entrée : agents par grade à gauche, un évaluateur par colonne, décision finale à droite. */
export function Grid({ c, me, canDecide, grades }: { c: Ceremony; me: string; canDecide: boolean; grades: string[] }) {
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Edit | null>(null);
  const open = c.status === "Ouverte";
  const spv = c.judges.filter((j) => j.team === "Supervisor team");
  const cs = c.judges.filter((j) => j.team === "Command Staff");
  const cols = c.judges.length + 2;
  const p = progress(c);

  const groups = useMemo(() => {
    const t = norm(q.trim());
    const rows = t ? c.rows.filter((r) => norm(`${r.matricule} ${name(r)} ${r.grade}`).includes(t)) : c.rows;
    const out: { grade: string; rows: CeremonyAgent[] }[] = [];
    for (const r of rows) {
      const last = out[out.length - 1];
      if (last?.grade === r.grade) last.rows.push(r);
      else out.push({ grade: r.grade, rows: [r] });
    }
    return out;
  }, [c.rows, q]);

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-3">
        <label className="relative w-full sm:w-72">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
          <span className="sr-only">Rechercher un agent</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un agent" className="h-10 w-full rounded-md border border-line bg-raised pr-3 pl-9 text-[13.5px] outline-none placeholder:text-text-3 hover:border-line-strong focus:border-accent" />
        </label>
        <Stat label="Agents" value={c.rows.length} />
        <Stat label="Évaluateurs" value={c.judges.length} />
        <Stat label="Avis donnés" value={`${p.given} / ${p.expected}`} ratio={p.expected ? p.given / p.expected : 0} />
        <Stat label="Décisions" value={`${p.decided} / ${c.rows.length}`} ratio={c.rows.length ? p.decided / c.rows.length : 0} />
      </div>

      <div className="card overflow-auto" style={{ maxHeight: "calc(100dvh - 240px)", minHeight: 260 }}>
        <table className="w-full table-fixed border-separate [--agent:132px] md:[--agent:200px] border-spacing-0 text-[13px]" style={{ minWidth: `calc(var(--agent) + 180px + ${c.judges.length * 112}px)` }}>
          <colgroup>
            <col style={{ width: "var(--agent)" }} />
            {c.judges.map((j) => <col key={j.id} />)}
            <col style={{ width: 180 }} />
          </colgroup>
          <thead>
            <tr>
              <th rowSpan={2} className="sticky top-0 left-0 z-30 border-r-2 border-b border-line-strong bg-panel px-4 pb-3 text-left align-bottom text-[11.5px] font-semibold tracking-wide text-text-3 uppercase">
                Agent
              </th>
              {spv.length > 0 && <TeamHead label="Supervisor team" count={spv.length} span={spv.length} />}
              {cs.length > 0 && <TeamHead label="Command Staff" count={cs.length} span={cs.length} />}
              {!c.judges.length && <th className="sticky top-0 z-20 border-b border-line-strong bg-panel" />}
              <th rowSpan={2} className="sticky top-0 z-20 border-b border-l-2 border-line-strong bg-panel px-4 pb-3 text-left align-bottom text-[11.5px] font-semibold tracking-wide text-text uppercase md:right-0 md:z-30">
                Décision finale
              </th>
            </tr>
            <tr>
              {c.judges.map((j, i) => (
                <th key={j.id} scope="col" className={cn("sticky top-8 z-20 border-b border-line-strong bg-panel px-2 py-2.5 align-top font-normal", (i === 0 || j.team !== c.judges[i - 1].team) ? "border-l-2" : "border-l", j.id === me && "shadow-[inset_0_-2px_0_var(--accent)]")}>
                  <span className="block min-w-0 text-center">
                    <span className="block min-w-0">
                      <span className="block truncate text-[12.5px] font-medium text-text" title={`${j.matricule} | ${name(j)} · ${j.grade}`}>{j.lastName}</span>
                      <span className="block truncate text-[11.5px] text-text-3">{j.id === me ? <span className="font-medium text-accent-ink">Vous</span> : j.grade}</span>
                    </span>
                  </span>
                </th>
              ))}
              {!c.judges.length && <th className="sticky top-8 z-20 border-b border-line-strong bg-panel px-3 py-2.5 text-left text-[12px] font-normal text-text-3">Personne n&apos;a le rôle Supervisor team ou Command Staff.</th>}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <GroupRows key={g.grade} grade={g.grade} rows={g.rows} c={c} me={me} open={open} canDecide={canDecide} cols={Math.max(cols, 3)} onEdit={setEdit} />
            ))}
            {!groups.length && (
              <tr>
                <td colSpan={Math.max(cols, 3)} className="px-5 py-8 text-center text-text-3">Aucun agent ne correspond.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Editor key={edit ? `${edit.kind}-${edit.agent.id}` : "none"} edit={edit} c={c} me={me} grades={grades} onClose={() => setEdit(null)} />
    </>
  );
}

function Stat({ label, value, ratio }: { label: string; value: string | number; ratio?: number }) {
  return (
    <div className="min-w-0">
      <p className="text-[11.5px] text-text-3">{label}</p>
      <p className="tabular text-[15px] font-semibold leading-tight">{value}</p>
      {ratio !== undefined && (
        <span className="mt-1 block h-1 w-20 overflow-hidden rounded-full bg-raised">
          <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round(ratio * 100)}%` }} />
        </span>
      )}
    </div>
  );
}

function TeamHead({ label, count, span }: { label: string; count: number; span: number }) {
  return (
    <th colSpan={span} className="sticky top-0 z-20 h-8 border-b border-l-2 border-line-strong bg-panel px-3 text-left text-[11.5px] font-semibold tracking-wide text-text-2 uppercase">
      {label} <span className="tabular font-normal text-text-3">· {count}</span>
    </th>
  );
}

/** Nombre d'avis de chaque sorte, pour la colonne de décision. */
function Tally({ ops }: { ops: { choice: string }[] }) {
  if (!ops.length) return <span className="text-[11.5px] text-text-3">Aucun avis</span>;
  const n = new Map<string, number>();
  for (const o of ops) n.set(o.choice, (n.get(o.choice) ?? 0) + 1);
  return (
    <span className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11.5px] text-text-2">
      {[...n].sort((a, b) => b[1] - a[1]).map(([k, v]) => (
        <span key={k} className="inline-flex items-center gap-1 whitespace-nowrap">
          <span aria-hidden className={cn("size-1.5 rounded-full", DOT[toneOf(k)])} />
          <span className="tabular">{v}</span> {k}
        </span>
      ))}
    </span>
  );
}

function GroupRows({ grade, rows, c, me, open, canDecide, cols, onEdit }: { grade: string; rows: CeremonyAgent[]; c: Ceremony; me: string; open: boolean; canDecide: boolean; cols: number; onEdit: (e: Edit) => void }) {
  return (
    <>
      <tr>
        <th colSpan={cols} scope="colgroup" className="border-b border-line-strong bg-bg p-0 text-left">
          <span className="sticky left-0 inline-flex items-center gap-2 px-4 py-2 text-[12px] font-semibold text-text">
            {grade}
            <span className="tabular rounded-full bg-raised px-1.5 text-[11px] font-medium text-text-3">{rows.length}</span>
          </span>
        </th>
      </tr>
      {rows.map((r) => {
        const d = c.decisions[r.id];
        const ops = Object.values(c.opinions[r.id] ?? {});
        return (
          <tr key={r.id} className="group">
            <th scope="row" className="sticky left-0 z-10 border-r-2 border-b border-line-strong bg-panel px-3 py-2 text-left font-normal group-hover:bg-raised">
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="shrink-0 max-md:hidden"><Avatar name={name(r)} size={28} /></span>
                <span className="min-w-0">
                  <span className="block truncate font-medium text-text">{name(r)}</span>
                  <span className="tabular block text-[12px] text-text-3">Matricule {r.matricule}</span>
                </span>
              </span>
            </th>
            {c.judges.map((j, i) => {
              const o = c.opinions[r.id]?.[j.id];
              const self = j.id === r.id;
              const mineCol = j.id === me;
              const mine = mineCol && open && !self;
              const first = i === 0 || j.team !== c.judges[i - 1].team;
              const body = self ? (
                <span className="text-[11.5px] text-text-3/50" title="On ne s'évalue pas soi-même">Soi-même</span>
              ) : o ? (
                <span className="flex min-w-0 flex-col items-center gap-1 py-2">
                  <Badge tone={toneOf(o.choice)} className="h-6 px-2.5 text-[12px]">
                    <span aria-hidden className="size-1.5 rounded-full bg-current" />
                    {o.choice}
                  </Badge>
                  {o.note && <span className="line-clamp-3 text-center text-[11.5px] leading-snug break-words text-text-2">{o.note}</span>}
                </span>
              ) : mine ? (
                <span className="inline-flex h-6 items-center gap-1 rounded-full border border-dashed border-line-strong px-2.5 text-[12px] text-text-3 group-hover/cell:border-accent group-hover/cell:text-accent-ink">
                  <Plus aria-hidden className="size-3" /> Avis
                </span>
              ) : null;
              return (
                <td key={j.id} className={cn("h-14 border-b border-line-strong p-0 group-hover:bg-raised/60", first ? "border-l-2" : "border-l", mineCol && "bg-accent/[0.06]")} title={o?.note ? `${o.choice} : ${o.note}` : undefined}>
                  {mine ? (
                    <button type="button" onClick={() => onEdit({ kind: "opinion", agent: r })} aria-label={`Mon avis sur ${name(r)}`} className="group/cell flex size-full min-h-14 items-center justify-center px-2 focus-visible:outline-2 focus-visible:outline-accent">
                      {body}
                    </button>
                  ) : (
                    <span className="flex min-h-14 items-center justify-center px-2">{body}</span>
                  )}
                </td>
              );
            })}
            {!c.judges.length && <td className="border-b border-line-strong" />}
            <td className="border-b border-l-2 border-line-strong bg-panel p-0 group-hover:bg-raised md:sticky md:right-0 md:z-10">
              {(() => {
                const body = d ? (
                  <span className="block min-w-0 space-y-1">
                    <Badge tone={toneOf(d.choice)} className="h-6 px-2.5 text-[12px]">
                      <span aria-hidden className="size-1.5 rounded-full bg-current" />
                      {d.choice}
                    </Badge>
                    {d.grade && <span className="block truncate text-[12px] text-text-2">→ {d.grade}</span>}
                    {d.note && <span className="line-clamp-3 text-[11.5px] leading-snug break-words text-text-2">{d.note}</span>}
                  </span>
                ) : (
                  <span className="block min-w-0 space-y-1.5">
                    {canDecide && open && <span className="inline-flex h-6 items-center rounded-full border border-line-strong px-2.5 text-[12px] font-medium text-text-2 group-hover/cell:border-accent group-hover/cell:text-text">Décider</span>}
                    <span className="block"><Tally ops={ops} /></span>
                  </span>
                );
                return canDecide && open ? (
                  <button type="button" onClick={() => onEdit({ kind: "decision", agent: r })} aria-label={`Décision pour ${name(r)}`} className="group/cell flex size-full min-h-14 items-center px-4 py-2 text-left focus-visible:outline-2 focus-visible:outline-accent">
                    {body}
                  </button>
                ) : (
                  <span className="flex min-h-14 items-center px-4 py-2" title={d?.note}>{body}</span>
                );
              })()}
            </td>
          </tr>
        );
      })}
    </>
  );
}

/** Fenêtre d'avis ou de décision : choix en grands boutons, commentaire, grade si promotion ou rétrogradation. */
function Editor({ edit, c, me, grades, onClose }: { edit: Edit | null; c: Ceremony; me: string; grades: string[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const agent = edit?.agent;
  const current = !edit ? undefined : edit.kind === "opinion" ? c.opinions[edit.agent.id]?.[me] : c.decisions[edit.agent.id];
  const [choice, setChoice] = useState(current?.choice ?? "");
  const [note, setNote] = useState(current?.note ?? "");
  const [grade, setGrade] = useState<string>(edit?.kind === "decision" ? (c.decisions[edit.agent.id]?.grade ?? "") : "");
  const [state, setState] = useState<CeremonyState>({});
  const [pending, start] = useTransition();

  useEffect(() => {
    const d = ref.current;
    if (edit && d && !d.open) d.showModal();
  }, [edit]);

  if (!edit || !agent) return null;
  const decision = edit.kind === "decision";
  const options = decision ? DECISIONS : OPINIONS;
  const others = c.judges.flatMap((j) => {
    const o = c.opinions[agent.id]?.[j.id];
    return o ? [{ j, o }] : [];
  });

  const save = (value: string) =>
    start(async () => {
      const res = decision ? await setDecision(c.id, agent.id, value, value && NEEDS_GRADE.includes(value) ? grade : "", note) : await setOpinion(c.id, agent.id, value, note);
      if (res.error) setState(res);
      else close();
    });
  const close = () => {
    ref.current?.close();
    onClose();
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={decision ? "Décision finale" : "Mon avis"}
      style={{ width: "min(560px, calc(100vw - 24px))" }}
      className="m-auto max-h-[calc(100dvh-32px)] overflow-y-auto rounded-2xl border border-line-strong bg-panel p-0 text-left text-text shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop:bg-black/60"
    >
      <div className="flex items-start gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold">{decision ? "Décision finale" : "Mon avis"}</h2>
          <p className="mt-0.5 text-[12.5px] text-text-3">{agent.matricule} | {name(agent)} · {agent.grade}</p>
        </div>
        <button type="button" onClick={close} aria-label="Fermer" className="grid size-8 place-items-center rounded-full text-text-3 hover:bg-hover hover:text-text">
          <X aria-hidden className="size-4" />
        </button>
      </div>
      <div className="space-y-4 p-5">
        {decision && (
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-text-2">Avis donnés ({others.length} / {c.judges.filter((j) => j.id !== agent.id).length})</p>
            {others.length ? (
              <ul className="max-h-40 divide-y divide-line overflow-y-auto rounded-md border border-line">
                {others.map(({ j, o }) => (
                  <li key={j.id} className="flex items-start gap-2 px-3 py-2 text-[12.5px]">
                    <Badge tone={toneOf(o.choice)} className="h-5 px-2 text-[11.5px]">{o.choice}</Badge>
                    <span className="min-w-0 flex-1">
                      <span className="text-text-2">{j.matricule} | {name(j)}</span>
                      {o.note && <span className="block text-text-3">{o.note}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12.5px] text-text-3">Aucun avis pour l&apos;instant.</p>
            )}
          </div>
        )}
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-text-2">{decision ? "Décision de la cérémonie" : "Votre avis"}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {options.map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={choice === o}
                onClick={() => setChoice(o)}
                className={cn("h-11 rounded-md border px-2 text-[13px] font-medium transition-colors", choice === o ? "border-accent bg-accent-soft text-text" : "border-line bg-raised text-text-2 hover:border-line-strong hover:text-text")}
              >
                {o}
              </button>
            ))}
          </div>
        </fieldset>
        {decision && NEEDS_GRADE.includes(choice) && (
          <label className="block space-y-1.5">
            <span className="block text-[13px] font-medium text-text-2">Nouveau grade</span>
            <select value={grade} onChange={(e) => setGrade(e.target.value)} className="h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent">
              <option value="">Non précisé</option>
              {grades.filter((g) => g !== agent.grade).map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </label>
        )}
        <label className="block space-y-1.5">
          <span className="block text-[13px] font-medium text-text-2">Commentaire <span className="font-normal text-text-3">(facultatif)</span></span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder={decision ? "Motif de la décision" : "Ce qui justifie votre avis"} className="min-h-20 w-full resize-y rounded-md border border-line bg-raised px-3 py-2.5 text-[13.5px] leading-relaxed outline-none placeholder:text-text-3 focus:border-accent" />
        </label>
        <FormMessage state={state} />
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3.5">
        {current && (
          <button type="button" disabled={pending} onClick={() => save("")} className="btn btn-ghost mr-auto text-danger disabled:opacity-60">
            {decision ? "Retirer la décision" : "Retirer mon avis"}
          </button>
        )}
        <button type="button" onClick={close} className="btn btn-ghost">Annuler</button>
        <button type="button" disabled={pending || !choice} onClick={() => save(choice)} className="btn btn-primary h-10 disabled:opacity-60">
          {pending ? "Un instant…" : "Enregistrer"}
        </button>
      </div>
    </dialog>
  );
}
