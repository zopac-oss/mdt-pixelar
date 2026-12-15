import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { commands, requireMe } from "@/lib/me";
import { PageHeader, Panel } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Input, Textarea } from "@/components/form";
import { saveSettings } from "../actions";
import { paSettings } from "../data";

export const metadata: Metadata = { title: "Paramètres Police Academy" };

export default async function PaSettingsPage() {
  const [me, s] = await Promise.all([requireMe(), paSettings()]);
  if (!commands(me, "Police Academy"))
    return (
      <div className="mx-auto mt-16 max-w-[460px] rounded-[var(--radius-lg)] border border-line bg-panel p-7 text-center">
        <Lock aria-hidden className="mx-auto size-5 text-accent" />
        <h1 className="mt-3 text-[17px] font-semibold">Réservé au Commanding Officer de la Police Academy</h1>
      </div>
    );
  return (
    <>
      <PageHeader title="Paramètres Police Academy" description="La grille de notation, le seuil de réussite, le formulaire de candidature et les étapes du suivi rookie." />
      <Panel title="Grille et formulaire">
        <ActionForm action={saveSettings} submit="Enregistrer les paramètres" className="grid gap-5 p-5 lg:grid-cols-2">
          <div className="space-y-4">
            <Textarea
              label="Grille de notation"
              name="criteria"
              hint="Un critère par ligne : Nom | note max | éliminatoire (oui ou vide)"
              defaultValue={s.criteria.map((k) => `${k.name} | ${k.max}${k.eliminatory ? " | oui" : ""}`).join("\n")}
              className="ident min-h-48 text-[13px]"
            />
            <Input label="Seuil de réussite (%)" name="threshold" type="number" min={0} max={100} defaultValue={s.threshold} />
          </div>
          <div className="space-y-4">
            <Textarea label="Questions du formulaire de candidature" name="questions" hint="Une question par ligne" defaultValue={s.questions.join("\n")} className="min-h-32" />
            <Textarea label="Étapes du suivi rookie" name="rookieChecks" hint="Une étape par ligne" defaultValue={s.rookieChecks.join("\n")} className="min-h-48" />
          </div>
        </ActionForm>
      </Panel>
    </>
  );
}
