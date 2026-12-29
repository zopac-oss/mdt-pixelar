import Link from "next/link";
import type { Metadata } from "next";
import { formatDate } from "@/lib/data";
import { inDivision, requireMe } from "@/lib/me";
import { PageHeader, Panel, Badge, Empty } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { ActionForm } from "@/components/ActionForm";
import { Input, Select } from "@/components/form";
import { createSession } from "../actions";
import { listCandidates, listPaSessions, listTemplates } from "../data";
import { sessionName } from "../model";

export const metadata: Metadata = { title: "Sessions Police Academy" };

export default async function PaSessionsPage() {
  const me = await requireMe();
  const canCreate = inDivision(me, "Police Academy");
  const [sessions, candidates, templates] = await Promise.all([
    listPaSessions(),
    listCandidates(),
    listTemplates(),
  ]);

  const countBySession = new Map<string, number>();
  for (const c of candidates) {
    countBySession.set(c.sessionId, (countBySession.get(c.sessionId) ?? 0) + 1);
  }

  const templateNameById = new Map(templates.map((t) => [t.id, t.name]));

  return (
    <>
      <PageHeader
        back={{ href: "/police/academy", label: "Police Academy" }}
        title="Sessions Police Academy"
        description="Sessions de recrutement et de formation (Nord / Sud). Ouvrez une session pour gérer les candidatures, la grille et le test final."
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <DataTable
          searchPlaceholder="Rechercher une session ou un formateur"
          filters={["Candidatures ouvertes", "Entretiens", "Formation", "En cours de notation", "Complétée"]}
          columns={[
            { label: "Session" },
            { label: "Type" },
            { label: "Début" },
            { label: "Grille" },
            { label: "Candidats", align: "right" },
            { label: "Statut" },
          ]}
          rows={sessions.map((s) => {
            const count = countBySession.get(s.id) ?? 0;
            const grid = s.templateId ? (templateNameById.get(s.templateId) ?? "—") : "—";
            return {
              id: s.id,
              href: `/police/academy/sessions/${s.id}`,
              filter: s.status,
              search: `${s.name} ${s.type} ${grid} ${s.trainers.join(" ")}`,
              cells: [
                <Link key="n" href={`/police/academy/sessions/${s.id}`} className="font-medium hover:underline">
                  Session du {sessionName(s)}
                </Link>,
                <Badge key="type">{s.type}</Badge>,
                <span key="start" className="ident">{formatDate(s.start)}</span>,
                <span key="grid" className="text-text-2">{grid}</span>,
                <span key="cnt" className="ident">{count}</span>,
                <Badge key="st" tone={s.status === "En cours de notation" ? "warn" : undefined}>{s.status}</Badge>,
              ],
            };
          })}
          empty="Aucune session enregistrée pour le moment."
        />

        {canCreate ? (
          <Panel title="Nouvelle session">
            <ActionForm action={createSession} submit="Créer la session" reset className="space-y-4 p-5">
              <Select
                label="Type de session"
                name="type"
                required
                options={[
                  { value: "Nord", label: "Nord" },
                  { value: "Sud", label: "Sud" },
                ]}
              />
              <Input label="Date de début" name="start" type="date" required />
              <Input label="Date de fin prévue" name="end" type="date" />
              <Select
                label="Grille d'évaluation"
                name="templateId"
                required
                options={templates.map((t) => ({ value: t.id, label: t.name }))}
              />
            </ActionForm>
          </Panel>
        ) : (
          <Panel title="Nouvelle session">
            <div className="p-5">
              <Empty>Réservé aux membres de la Police Academy.</Empty>
            </div>
          </Panel>
        )}
      </div>
    </>
  );
}