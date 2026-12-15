import type { Metadata } from "next";
import { directory, formatDate, listGroups, listSimple } from "@/lib/data";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { CitizenLink } from "../../registry/_cells";
import { EntryForm, StatusSelect } from "../../registry/EntryForm";
import { citizenOptions } from "../../registry/options";
import { SIMPLE } from "../../registry/simple";

export const metadata: Metadata = { title: "Dossiers Metro" };
const STATUS = SIMPLE.case.statuses;

export default async function CasesPage() {
  const [rows, groups, dir] = await Promise.all([listSimple("case"), listGroups(), directory()]);
  const open = rows.filter((r) => r.status !== "Clos");
  return (
    <>
      <PageHeader title="Dossiers d'enquête" description={`${open.length} dossier${open.length > 1 ? "s" : ""} en cours. Chaque dossier vise un groupuscule ou une personne.`} />
      <div className="mb-6 flex">
        <EntryForm
          kind="case"
          button="Ouvrir un dossier"
          title="Nouveau dossier"
          citizens={citizenOptions(dir)}
          fields={[
            { name: "title", label: "Titre", type: "text", required: true, placeholder: "Ex. Réseau de cocaïne de Grove Street" },
            { name: "group", label: "Groupuscule visé", type: "select", options: groups.map((g) => g.name) },
            { name: "citizen", label: "Personne visée", type: "citizen" },
            { name: "lead", label: "Enquêteur principal", type: "select", options: dir.agents.map((a) => `${a.matricule} | ${a.firstName} ${a.lastName}`) },
            { name: "summary", label: "Résumé", type: "textarea", required: true, placeholder: "Ce que l'on sait, ce que l'on cherche." },
          ]}
        />
      </div>
      {rows.length ? (
        <ul className="grid gap-4 lg:grid-cols-2">
          {rows.map((c) => {
            const g = groups.find((x) => x.name === c.group);
            return (
              <li key={c.id} className="flex flex-col rounded-[var(--radius-lg)] border border-line bg-panel">
                <div className="flex items-start gap-3 border-b border-line px-5 py-4">
                  <span className="min-w-0 flex-1">
                    <span className="label-mono block">Ouvert le {formatDate(c.createdAt)}</span>
                    <span className="mt-0.5 block font-semibold">{c.title}</span>
                  </span>
                  <StatusSelect kind="case" id={c.id} status={c.status} options={STATUS} />
                </div>
                <p className="flex-1 px-5 py-4 text-[13.5px] whitespace-pre-line text-text-2">{c.summary}</p>
                <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3 text-[12.5px] text-text-3">
                  {g && (
                    <Badge>
                      <span aria-hidden className="size-2 rounded-full" style={{ background: g.color }} />
                      {g.name}
                    </Badge>
                  )}
                  {c.citizen && <CitizenLink id={c.citizen} name={dir.citizenName(c.citizen)} />}
                  <span className="ml-auto">Enquêteur : {c.lead ?? c.createdBy}</span>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-line bg-panel">
          <Empty>Aucun dossier. Ouvrez le premier avec le bouton ci-dessus.</Empty>
        </div>
      )}
    </>
  );
}
