"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { MessageSquareText, Search, X } from "lucide-react";
import { Badge } from "@/components/ui";
import { FormMessage } from "@/components/form";
import { cn } from "@/lib/cn";
import { setDecision, setOpinion, type CeremonyState } from "../actions";
import { DECISIONS, NEEDS_GRADE, OPINIONS, toneOf, type Ceremony, type CeremonyAgent } from "../types";

type Edit = { kind: "opinion"; agent: CeremonyAgent } | { kind: "decision"; agent: CeremonyAgent };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const name = (a: CeremonyAgent) => `${a.firstName} ${a.lastName}`;

/** Tableau à double entrée : agents par grade à gauche, un évaluateur par colonne, décision finale à droite. */
export function Grid({ c, me, canDecide, grades }: { c: Ceremony; me: string; canDecide: boolean; grades: string[] }) {
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Edit | null>(null);
  const open = c.status === "Ouverte";
  const meJudge = c.judges.some((j) => j.id === me);
  const spv = c.judges.filter((j) => j.team === "Supervisor team");
  const cs = c.judges.filter((j) => j.team === "Command Staff");
  const cols = c.judges.length + 2;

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
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <label className="relative min-w-56 flex-1 sm:max-w-80">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
          <span className="sr-only">Rechercher un agent</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Matricule, nom ou grade" className="h-10 w-full rounded-md border border-line bg-raised pr-3 pl-9 text-[13.5px] outline-none placeholder:text-text-3 hover:border-line-strong focus:border-accent" />
        </label>
        <p className="text-[12.5px] text-text-3">
          {open
            ? meJudge
              ? "Cliquez dans votre colonne (en bleu) pour donner votre avis sur un agent."
              : canDecide
              ? "Vous n'avez pas de colonne ; vous rendez la décision finale."
              : "Lecture seule : vous n'avez pas de colonne dans cette fiche."
            : "Cérémonie clôturée : la fiche est en lecture seule."}
        </p>
      </div>

      <div className="card overflow-auto" style={{ maxHeight: "calc(100dvh - 250px)", minHeight: 280 }}>
        <table className="w-max min-w-full border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr>
              <th rowSpan={2} className="sticky top-0 left-0 z-30 min-w-[210px] border-r border-b border-line bg-panel px-4 py-2 text-left align-bottom text-[12px] font-medium text-text-3">
                Agent
              </th>
              {spv.length > 0 && <th colSpan={spv.length} className="sticky top-0 z-20 h-9 border-b border-l border-line bg-panel px-3 text-left text-[12px] font-semibold text-text-2">Supervisor team</th>}
              {cs.length > 0 && <th colSpan={cs.length} className="sticky top-0 z-20 h-9 border-b border-l border-line bg-panel px-3 text-left text-[12px] font-semibold text-text-2">Command Staff</th>}
              <th rowSpan={2} className="sticky top-0 right-0 z-30 min-w-[180px] border-b border-l border-line bg-raised px-3 py-2 text-left align-bottom text-[12px] font-semibold text-text">
                Décision finale
              </th>
            </tr>
            <tr>
              {c.judges.map((j, i) => (
                <th key={j.id} scope="col" className={cn("sticky top-9 z-20 w-[124px] min-w-[124px] border-b border-line px-2.5 py-2 text-left align-top font-normal", j.id === me ? "bg-raised text-accent-ink shadow-[inset_0_-2px_0_var(--accent)]" : "bg-panel", (i === 0 || j.team !== c.judges[i - 1].team) && "border-l")}>
                  <span className="block truncate text-[12.5px] font-medium text-text" title={`${j.matricule} | ${name(j)}`}>{j.matricule} | {j.lastName}</span>
                  <span className="block truncate text-[11.5px] text-text-3">{j.id === me ? "Vous" : j.grade}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <GroupRows key={g.grade} grade={g.grade} rows={g.rows} c={c} me={me} open={open} canDecide={canDecide} cols={cols} onEdit={setEdit} />
            ))}
            {!groups.length && (
              <tr>
                <td colSpan={cols} className="px-5 py-8 text-center text-text-3">Aucun agent ne correspond.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Editor key={edit ? `${edit.kind}-${edit.agent.id}` : "none"} edit={edit} c={c} me={me} grades={grades} onClose={() => setEdit(null)} />
    </>
  );
}

function GroupRows({ grade, rows, c, me, open, canDecide, cols, onEdit }: { grade: string; rows: CeremonyAgent[]; c: Ceremony; me: string; open: boolean; canDecide: boolean; cols: number; onEdit: (e: Edit) => void }) {
  return (
    <>
      <tr>
        <th colSpan={cols} scope="colgroup" className="border-b border-line bg-bg px-0 py-0 text-left">
          <span className="sticky left-0 inline-block px-4 py-1.5 text-[11.5px] font-semibold tracking-wide text-accent-ink uppercase">
            {grade} <span className="tabular font-normal text-text-3">· {rows.length}</span>
          </span>
        </th>
      </tr>
      {rows.map((r) => {
        const d = c.decisions[r.id];
        const ops = Object.values(c.opinions[r.id] ?? {});
        return (
          <tr key={r.id} className="group">
            <th scope="row" className="sticky left-0 z-10 border-r border-b border-line bg-panel px-4 py-2 text-left font-normal group-hover:bg-hover">
              <span className="block truncate font-medium text-text">{name(r)}</span>
              <span className="block text-[12px] text-text-3"><span className="tabular">Mat. {r.matricule}</span> · {r.grade}</span>
            </th>
            {c.judges.map((j, i) => {
              const o = c.opinions[r.id]?.[j.id];
              const self = j.id === r.id;
              const mine = j.id === me && open && !self;
              const first = i === 0 || j.team !== c.judges[i - 1].team;
              const body = self ? (
                <span className="text-text-3" title="On ne s'évalue pas soi-même">—</span>
              ) : o ? (
                <span className="flex items-center gap-1">
                  <Badge tone={toneOf(o.choice)} className="h-5 px-2 text-[11.5px]">{o.choice}</Badge>
                  {o.note && <MessageSquareText aria-label="Avec un commentaire" className="size-3.5 shrink-0 text-text-3" />}
                </span>
              ) : (
                <span className="text-[12px] text-text-3">{mine ? "Donner mon avis" : "·"}</span>
              );
              return (
                <td key={j.id} className={cn("h-12 border-b border-line p-0", first && "border-l", j.id === me && !self && "bg-accent-soft/40")} title={o?.note ? `${o.choice} : ${o.note}` : undefined}>
                  {mine ? (
                    <button type="button" onClick={() => onEdit({ kind: "opinion", agent: r })} className="flex size-full min-h-12 items-center px-2.5 text-left hover:bg-hover focus-visible:outline-2 focus-visible:outline-accent">
                      {body}
                    </button>
                  ) : (
                    <span className="flex min-h-12 items-center px-2.5">{body}</span>
                  )}
                </td>
              );
            })}
            <td className="sticky right-0 z-10 border-b border-l border-line bg-raised p-0">
              {(() => {
                const body = d ? (
                  <span className="block">
                    <Badge tone={toneOf(d.choice)} className="h-5 px-2 text-[11.5px]">{d.choice}</Badge>
                    {(d.grade || d.note) && <span className="mt-0.5 block max-w-[160px] truncate text-[11.5px] text-text-3">{[d.grade && `→ ${d.grade}`, d.note].filter(Boolean).join(" · ")}</span>}
                  </span>
                ) : (
                  <span className="text-[12px] text-text-3">{canDecide && open ? "Décider" : "En attente"}{ops.length > 0 && <span className="tabular"> · {ops.length} avis</span>}</span>
                );
                return canDecide && open ? (
                  <button type="button" onClick={() => onEdit({ kind: "decision", agent: r })} className="flex size-full min-h-12 items-center px-3 text-left hover:bg-hover focus-visible:outline-2 focus-visible:outline-accent">
                    {body}
                  </button>
                ) : (
                  <span className="flex min-h-12 items-center px-3" title={d?.note}>{body}</span>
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
