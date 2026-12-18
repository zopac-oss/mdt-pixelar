import type { Metadata } from "next";
import { Map as MapIcon } from "lucide-react";
import { LinkViewer } from "@/components/LinkViewer";
import { listSimple } from "@/lib/data";
import { inDivision, requireMe } from "@/lib/me";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";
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
              { name: "units", label: "Unités engagées", type: "text", placeholder: "Ex. 4 patrouilles, négociateur, Metropolitan Division" },
              { name: "url", label: "Lien d'un schéma (facultatif)", type: "text", placeholder: "https://…" },
              { name: "note", label: "Situation", type: "textarea", placeholder: "Quand appliquer ce plan : le contexte, les risques." },
              { name: "steps", label: "Étapes (une par ligne)", type: "textarea", required: true, placeholder: "Boucler le périmètre et couper la circulation\nÉtablir le contact avec les preneurs d'otage\n…" },
            ]}
          />
        )}
      />
      {cats.length ? (
        <div className="space-y-6">
          {cats.map((cat) => (
            <section key={cat}>
              <h2 className="mb-3 text-[15px] font-semibold">{cat}</h2>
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
      ) : (
        <div className="card">
          <Empty>{metro ? "Aucun plan. Ajoutez le premier avec le bouton ci-dessus." : "Aucun plan opérationnel pour l'instant."}</Empty>
        </div>
      )}
    </>
  );
}
