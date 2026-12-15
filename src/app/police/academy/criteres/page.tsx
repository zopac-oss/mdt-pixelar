import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { commands, requireMe } from "@/lib/me";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Input, Textarea } from "@/components/form";
import { deleteTemplate, saveRookieChecks, saveTemplate } from "../actions";
import { listPaSessions, listTemplates, paSettings } from "../data";
import type { PaTemplate } from "../model";

export const metadata: Metadata = { title: "Template critères" };

const asText = (t: PaTemplate) => t.criteria.map((k) => `${k.name} | ${k.max}${k.eliminatory ? " | oui" : ""}`).join("\n");

function TemplateForm({ t }: { t?: PaTemplate }) {
  return (
    <ActionForm action={saveTemplate} submit={t ? "Enregistrer" : "Créer le template"} reset={!t} className="space-y-4 p-5">
      {t && <input type="hidden" name="id" value={t.id} />}
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
        <Input label="Nom" name="name" required defaultValue={t?.name} placeholder="Ex. PA Nord" />
        <Input label="Seuil de réussite (%)" name="threshold" type="number" min={0} max={100} required defaultValue={t?.threshold ?? 60} />
      </div>
      <Textarea
        label="Critères"
        name="criteria"
        required
        defaultValue={t ? asText(t) : ""}
        hint="Un critère par ligne : Nom | note max | oui si éliminatoire. Un critère éliminatoire noté sous la moitié élimine le candidat."
        className="min-h-40 font-mono text-[12.5px]"
        placeholder={"Conduite | 4\nComportement | 4 | oui"}
      />
    </ActionForm>
  );
}

export default async function CriteresPage() {
  const [me, templates, sessions, settings] = await Promise.all([requireMe(), listTemplates(), listPaSessions(), paSettings()]);
  const lead = commands(me, "Police Academy");

  return (
    <>
      <PageHeader title="Template critères" description="Les grilles de notation des sessions et les critères du suivi rookie." />
      <div className="space-y-5">
        {templates.map((t) => {
          const used = sessions.filter((s) => (s.templateId ?? templates[0].id) === t.id).length;
          return (
            <Panel
              key={t.id}
              title={t.name}
              action={
                <span className="flex items-center gap-3 text-[12.5px] text-text-3">
                  {t.criteria.length} critères · seuil {t.threshold} % · {used} session{used > 1 ? "s" : ""}
                  {lead && !used && (
                    <form action={deleteTemplate}>
                      <input type="hidden" name="id" value={t.id} />
                      <button type="submit" aria-label={`Supprimer ${t.name}`} className="grid size-7 place-items-center rounded-md hover:bg-hover hover:text-danger">
                        <Trash2 aria-hidden className="size-4" />
                      </button>
                    </form>
                  )}
                </span>
              }
            >
              {lead ? (
                <TemplateForm t={t} />
              ) : (
                <ul className="divide-y divide-line">
                  {t.criteria.map((k) => (
                    <li key={k.name} className="flex items-center gap-3 px-5 py-2.5 text-[13.5px]">
                      <span className="flex-1">{k.name}</span>
                      {k.eliminatory && <Badge tone="danger">Critère éliminatoire</Badge>}
                      <span className="ident text-text-3">/ {k.max}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          );
        })}

        {lead && (
          <Panel title="Nouveau template">
            <TemplateForm />
          </Panel>
        )}

        <Panel title="Critères du suivi rookie" action={<span className="ident text-[12.5px] text-text-3">{settings.rookieChecks.length}</span>}>
          {lead ? (
            <ActionForm action={saveRookieChecks} submit="Enregistrer" className="p-5">
              <Textarea label="Un critère par ligne" name="rookieChecks" required defaultValue={settings.rookieChecks.join("\n")} className="min-h-48" />
            </ActionForm>
          ) : (
            <ol className="divide-y divide-line">
              {settings.rookieChecks.map((k, i) => (
                <li key={k} className="flex gap-3 px-5 py-2.5 text-[13.5px]"><span className="ident w-6 text-text-3">{i + 1}</span>{k}</li>
              ))}
            </ol>
          )}
        </Panel>
        {!lead && <p className="text-[12.5px] text-text-3">Seul le Commanding Officer de la Police Academy modifie les grilles.</p>}
      </div>
    </>
  );
}
