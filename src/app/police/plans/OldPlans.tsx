import { Map as MapIcon } from "lucide-react";
import { LinkViewer } from "@/components/LinkViewer";
import { Badge, Panel } from "@/components/ui";
import type { SimpleEntry } from "../registry/simple";
import { StatusSelect } from "../registry/EntryForm";
import { PLAN_CATEGORIES, SIMPLE } from "../registry/simple";

/** Plans écrits de l'ancienne version (titre + étapes), gardés tant qu'ils ne sont pas archivés. */
export function OldPlans({ plans, metro }: { plans: SimpleEntry[]; metro: boolean }) {
  const cats = PLAN_CATEGORIES.filter((c) => plans.some((d) => d.category === c));
  return (
    <section className="mt-10">
      <h2 className="mb-1 text-[15px] font-semibold">Anciens plans écrits</h2>
      <p className="mb-4 text-[12.5px] text-text-3">Plans rédigés avant l&apos;éditeur visuel. {metro && "Passez-les en « Archivé » une fois redessinés."}</p>
      <div className="space-y-6">
        {cats.map((cat) => (
          <section key={cat}>
            <h3 className="mb-3 text-[13.5px] font-semibold text-text-2">{cat}</h3>
            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {plans.filter((d) => d.category === cat).map((d) => {
                const steps = (d.steps ?? "").split(/\n+/).map((s) => s.trim()).filter(Boolean);
                return (
                  <Panel
                    key={d.id}
                    title={d.title}
                    action={metro ? <StatusSelect kind="plan" id={d.id} status={d.status} options={SIMPLE.plan.statuses} /> : d.units ? <Badge>{d.units}</Badge> : undefined}
                  >
                    <div className="space-y-3 px-5 py-4">
                      {metro && d.units && <Badge>{d.units}</Badge>}
                      {d.note && <p className="text-[13px] whitespace-pre-line text-text-2">{d.note}</p>}
                      {steps.length > 0 && (
                        <ol className="space-y-2.5">
                          {steps.map((s, i) => (
                            <li key={i} className="flex gap-3 text-[13.5px] text-text-2">
                              <span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-raised text-[12px] font-semibold text-text">{i + 1}</span>
                              <span className="pt-0.5">{s.replace(/^\d+[.)]\s*/, "")}</span>
                            </li>
                          ))}
                        </ol>
                      )}
                      {d.url && (
                        <LinkViewer url={d.url} title={`Schéma · ${d.title}`} className="btn btn-ghost h-10 gap-2">
                          <MapIcon aria-hidden className="size-4" />
                          Voir le schéma
                        </LinkViewer>
                      )}
                      <p className="text-[11.5px] text-text-3">Rédigé par {d.createdBy}</p>
                    </div>
                  </Panel>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
