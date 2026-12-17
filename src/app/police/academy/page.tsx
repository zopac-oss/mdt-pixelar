import Link from "next/link";
import { PaGate } from "./PaGate";
import type { Metadata } from "next";
import { Archive, Plus } from "lucide-react";
import { listAgents } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { ActionForm } from "@/components/ActionForm";
import { Input, Select } from "@/components/form";
import { createSession } from "./actions";
import { listCandidates, listPaSessions, listTemplates } from "./data";
import { isArchived } from "./model";
import { requireMe } from "@/lib/me";
import { TrainingsPanel } from "./formations/TrainingsPanel";

export const metadata: Metadata = { title: "Sessions P.A" };

export default function Page(props: PageProps<"/police/academy">) {
  return (
    <PaGate>
      <SessionsPage {...props} />
    </PaGate>
  );
}

async function SessionsPage({ searchParams }: PageProps<"/police/academy">) {
  const archives = (await searchParams).archives === "1";
  const [sessions, candidates, agents, templates] = await Promise.all([listPaSessions(), listCandidates(), listAgents(), listTemplates()]);
  const trainers = agents.filter((a) => a.status !== "Suspendu" && a.profile?.divisions.includes("Police Academy"));
  const shown = sessions.filter((s) => isArchived(s) === archives);
  const tpl = (id?: string) => (templates.find((t) => t.id === id) ?? templates[0]).name;

  return (
    <>
      <PageHeader
        title={archives ? "Sessions P.A archivées" : "Sessions P.A"}
        description={archives ? "Les promotions complétées." : "Une session = une promotion : candidatures, entretiens, formation et notation."}
        actions={
          <Link href={archives ? "/police/academy" : "/police/academy?archives=1"} className="btn btn-ghost h-9">
            <Archive aria-hidden className="size-4" />
            {archives ? "Sessions en cours" : "Archives"}
          </Link>
        }
      />

      {!archives && (
        <details className="group mb-5 card">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 font-semibold">
            <Plus aria-hidden className="size-4 text-accent" />
            Ajouter une session
          </summary>
          <ActionForm action={createSession} submit="Créer la session" reset className="border-t border-line p-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Input label="Nom" name="name" required placeholder="Ex. Promotion Yuki" />
              <Select label="Type" name="type" required options={["Nord", "Sud"]} />
              <Select label="Template de critères" name="templateId" required defaultValue={templates[0].id} options={templates.map((t) => ({ value: t.id, label: t.name }))} />
              <Input label="Début" name="start" type="date" required />
              <Input label="Fin (prévue)" name="end" type="date" />
            </div>
            <fieldset className="mt-4">
              <legend className="mb-2 text-[13px] font-medium text-text-2">Formateurs</legend>
              {trainers.length ? (
                <div className="flex flex-wrap gap-2">
                  {trainers.map((a) => (
                    <label key={a.id} className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-line bg-raised px-3 text-[13px] has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
                      <input type="checkbox" name="trainers" value={`${a.matricule} | ${a.firstName} ${a.lastName}`} className="accent-[var(--accent)]" />
                      {a.matricule} | {a.firstName} {a.lastName}
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-text-3">Aucun agent dans la Police Academy pour l&apos;instant.</p>
              )}
            </fieldset>
          </ActionForm>
        </details>
      )}

      <DataTable
        searchPlaceholder="Rechercher une session"
        filters={["Nord", "Sud"]}
        columns={[{ label: "Nom" }, { label: "Type" }, { label: "Statut" }, { label: "Candidats", align: "right" }, { label: "Template de critères" }]}
        rows={shown.map((s) => ({
          id: s.id,
          href: `/police/academy/sessions/${s.id}`,
          filter: s.type,
          search: `${s.name} ${s.type} ${s.status}`,
          cells: [
            <span key="n" className="font-medium">{s.name}</span>,
            <span key="t" className="text-text-2">PA {s.type.toLowerCase()}</span>,
            <span key="s">{s.status}</span>,
            <span key="c" className="ident">{candidates.filter((c) => c.sessionId === s.id).length}</span>,
            <span key="g" className="text-text-2">{tpl(s.templateId)}</span>,
          ],
        }))}
        empty={archives ? "Aucune session archivée." : "Aucune session en cours. Ajoutez la prochaine promotion."}
      />
      <TrainingsPanel me={await requireMe()} className="mt-6" />
    </>
  );
}
