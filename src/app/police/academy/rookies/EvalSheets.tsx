import { Trash2 } from "lucide-react";
import { formatDateTime } from "@/lib/data";
import { Badge, Empty, Panel } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { ConfirmAction } from "@/components/ConfirmAction";
import { cn } from "@/lib/cn";
import { addRookieEval, deleteRookieEval } from "./eval-actions";
import { EVAL_CRITERIA, MARKS, evalVerdict, type RookieEval } from "./eval";

const tone = (m?: string) => MARKS.find((x) => x.v === m);

/** Onglet « Fiches d'évaluation » : le tableau de suivi, la nouvelle fiche et l'historique. */
export function EvalSheets({ rookieId, evals, canWrite, canDelete }: { rookieId: string; evals: RookieEval[]; canWrite: boolean; canDelete: boolean }) {
  const shown = evals.slice(0, 8).reverse();
  const verdict = evalVerdict(evals);
  return (
    <div className="space-y-5">
      <Panel title="Suivi global" action={<Badge tone={verdict.ready ? "ok" : "warn"}>{verdict.ready ? "Peut passer FL" : "Pas encore prêt"}</Badge>}>
        <p className="border-b border-line px-5 py-3 text-[13px] text-text-2">{verdict.text}</p>
        {shown.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead className="text-[11.5px] text-text-3">
                <tr className="border-b border-line">
                  <th scope="col" className="px-5 py-2 text-left font-medium">Critère</th>
                  {shown.map((e) => <th key={e.id} scope="col" className="px-2 py-2 font-medium tabular whitespace-nowrap">{formatDateTime(e.at).slice(0, 5)}</th>)}
                  <th scope="col" className="px-5 py-2 text-right font-medium">Acquis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {EVAL_CRITERIA.map((c) => {
                  const ok = evals.filter((e) => e.marks[c] === "ok").length;
                  const n = evals.filter((e) => e.marks[c]).length;
                  return (
                    <tr key={c}>
                      <th scope="row" className="px-5 py-2 text-left font-medium">{c}</th>
                      {shown.map((e) => {
                        const t = tone(e.marks[c]);
                        return (
                          <td key={e.id} className="px-2 py-2 text-center" title={t ? `${t.label}${e.comments[c] ? ` : ${e.comments[c]}` : ""}` : "Non évalué"}>
                            <span className={cn("inline-block size-3 rounded-full", t ? t.tone : "border border-line-strong")} />
                            <span className="sr-only">{t?.label ?? "Non évalué"}</span>
                          </td>
                        );
                      })}
                      <td className="px-5 py-2 text-right tabular text-text-2">{ok}/{n}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="flex flex-wrap gap-4 px-5 py-2.5 text-[12px] text-text-3">
              {MARKS.map((m) => <span key={m.v} className="inline-flex items-center gap-1.5"><span className={cn("size-2.5 rounded-full", m.tone)} />{m.label}</span>)}
            </p>
          </div>
        ) : <Empty>Aucune fiche. Remplissez la première après une patrouille.</Empty>}
      </Panel>

      {canWrite && (
        <Panel title="Nouvelle fiche d'évaluation">
          <ActionForm action={addRookieEval.bind(null, rookieId)} submit="Enregistrer la fiche" reset className="p-5">
            <div className="@container/stack">
              <table className="@max-[560px]/stack:stacked-grid w-full text-[13px]">
                <thead className="text-[11.5px] text-text-3">
                  <tr className="border-b border-line">
                    <th scope="col" className="py-2 pr-3 text-left font-medium">Critère</th>
                    {MARKS.map((m) => <th key={m.v} scope="col" className="px-2 py-2 font-medium">{m.label}</th>)}
                    <th scope="col" className="py-2 pl-3 text-left font-medium">Commentaire</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {EVAL_CRITERIA.map((c) => (
                    <tr key={c}>
                      <th scope="row" className="py-2 pr-3 text-left font-medium">{c}</th>
                      {MARKS.map((m) => (
                        <td key={m.v} data-label={m.label} className="px-2 py-2 text-center">
                          <input type="radio" name={`m:${c}`} value={m.v} aria-label={`${c} : ${m.label}`} className="size-4 accent-[var(--color-accent)]" />
                        </td>
                      ))}
                      <td data-full="" className="py-2 pl-3">
                        <input name={`c:${c}`} maxLength={300} aria-label={`Commentaire : ${c}`} placeholder="Facultatif" className="h-8 w-full rounded-md border border-line bg-raised px-2.5 text-[13px] outline-none focus:border-accent" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <label className="mt-4 grid gap-1.5 text-[12.5px] font-medium text-text-2">
              Bilan de la patrouille
              <textarea name="comment" maxLength={1500} className="min-h-20 rounded-md border border-line bg-raised px-3 py-2 text-[13.5px] text-text outline-none focus:border-accent" placeholder="Points forts, points à travailler, prochaine étape." />
            </label>
            <label className="mt-3 flex items-center gap-2 text-[13.5px]">
              <input type="checkbox" name="ready" className="size-4 accent-[var(--color-accent)]" />
              Je le juge prêt à passer son FL
            </label>
          </ActionForm>
        </Panel>
      )}

      {evals.length > 0 && (
        <Panel title={`Fiches (${evals.length})`}>
          <ol className="divide-y divide-line">
            {evals.map((e) => (
              <li key={e.id} className="px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <p className="min-w-0 flex-1 text-[12px] text-text-3">{e.by} · {formatDateTime(e.at)}</p>
                  {e.ready && <Badge tone="ok">Prêt FL</Badge>}
                  {canDelete && (
                    <ConfirmAction action={deleteRookieEval.bind(null, e.id)} ask="Supprimer cette fiche ?" label="Supprimer la fiche" className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-danger-soft hover:text-danger">
                      <Trash2 aria-hidden className="size-4" />
                    </ConfirmAction>
                  )}
                </div>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {EVAL_CRITERIA.filter((c) => e.marks[c]).map((c) => (
                    <li key={c} className="inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-0.5 text-[12px]" title={e.comments[c]}>
                      <span className={cn("size-2 rounded-full", tone(e.marks[c])?.tone)} />{c}{e.comments[c] && <span className="text-text-3">· {e.comments[c]}</span>}
                    </li>
                  ))}
                </ul>
                {e.comment && <p className="mt-2 text-[13.5px] whitespace-pre-line">{e.comment}</p>}
              </li>
            ))}
          </ol>
        </Panel>
      )}
    </div>
  );
}
