import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { listSimple } from "@/lib/data";
import { inDivision, requireMe } from "@/lib/me";
import { Empty, PageHeader, Panel } from "@/components/ui";
import { EntryForm, StatusSelect } from "../registry/EntryForm";
import { PLAN_CATEGORIES, SIMPLE } from "../registry/simple";

export const metadata: Metadata = { title: "Plans opérationnels" };

/** Plans des interventions majeures : lus par tous, écrits par la Metropolitan Division. */
export default async function PlansPage() {
  const metro = inDivision(await requireMe(), "Metropolitan Division");
  const plans = (await listSimple("plan")).filter((d) => d.status !== "Archivé");
  const cats = PLAN_CATEGORIES.filter((c) => plans.some((d) => d.category === c));
  return (
    <>
      <PageHeader
        title="Plans opérationnels"
        description="La marche à suivre pour les interventions majeures. Rédigés par la Metropolitan Division."
        actions={metro && (
          <EntryForm
            kind="plan"
            button="Ajouter un plan"
            title="Nouveau plan opérationnel"
            citizens={[]}
            fields={[
              { name: "title", label: "Titre", type: "text", required: true, placeholder: "Ex. Prise d'otage en banque" },
              { name: "category", label: "Type d'intervention", type: "select", options: PLAN_CATEGORIES, required: true },
              { name: "url", label: "Lien du plan", type: "text", required: true, placeholder: "https://…" },
              { name: "note", label: "Résumé", type: "textarea" },
            ]}
          />
        )}
      />
      {cats.length ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {cats.map((cat) => (
            <Panel key={cat} title={cat}>
              <ul className="divide-y divide-line">
                {plans.filter((d) => d.category === cat).map((d) => (
                  <li key={d.id} className="flex items-start gap-3 px-5 py-3.5">
                    <span className="min-w-0 flex-1">
                      <a href={d.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium hover:text-accent-ink">
                        {d.title}
                        <ExternalLink aria-hidden className="size-3.5 text-text-3" />
                      </a>
                      {d.note && <span className="mt-0.5 block text-[12.5px] text-text-2">{d.note}</span>}
                      <span className="mt-0.5 block text-[11.5px] text-text-3">Ajouté par {d.createdBy}</span>
                    </span>
                    {metro && <StatusSelect kind="plan" id={d.id} status={d.status} options={SIMPLE.plan.statuses} />}
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      ) : (
        <div className="card">
          <Empty>{metro ? "Aucun plan. Ajoutez le premier avec le bouton ci-dessus." : "Aucun plan opérationnel pour l'instant."}</Empty>
        </div>
      )}
    </>
  );
}
