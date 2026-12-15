import type { Metadata } from "next";
import { listAgents, listReports } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { listRookieFiles, paSettings } from "../data";

export const metadata: Metadata = { title: "Suivi rookie" };
const VALID = ["Validé", "Transmis DOJ", "Jugé", "Clôturé"];

export default async function RookiesPage() {
  const [agents, files, settings, reports] = await Promise.all([listAgents(), listRookieFiles(), paSettings(), listReports()]);
  const rookies = agents.filter((a) => a.grade === "Rookie");
  const byId = new Map(files.map((f) => [f.id, f]));
  return (
    <>
      <PageHeader title="Suivi rookie" description={`${rookies.length} rookie${rookies.length > 1 ? "s" : ""} en formation. Chaque étape validée garde le nom du formateur et la date.`} />
      <DataTable
        searchPlaceholder="Nom, matricule ou référent"
        columns={[{ label: "Rookie" }, { label: "Référent" }, { label: "Progression" }, { label: "Rapports validés", align: "right" }, { label: "Dernier retour" }]}
        rows={rookies.map((a) => {
          const f = byId.get(a.id);
          const done = settings.rookieChecks.filter((k) => f?.checks[k]).length;
          const pct = Math.round((done / settings.rookieChecks.length) * 100);
          const last = f?.notes.at(-1);
          return {
            id: a.id,
            href: `/police/academy/rookies/${a.id}`,
            search: `${a.matricule} ${a.firstName} ${a.lastName} ${f?.referent ?? ""}`,
            cells: [
              <span key="n" className="font-medium"><span className="ident text-accent-ink">{a.matricule}</span> {a.firstName} {a.lastName}</span>,
              <span key="r" className="text-text-2">{f?.referent ?? "—"}</span>,
              <span key="p" className="flex items-center gap-3">
                <span className="h-1.5 w-28 overflow-hidden rounded-full bg-raised"><span className="block h-full bg-accent" style={{ width: `${pct}%` }} /></span>
                <span className="ident text-[12.5px] text-text-2">{done}/{settings.rookieChecks.length}</span>
              </span>,
              <span key="ra" className="ident">{reports.filter((r) => r.authorId === a.id && VALID.includes(r.status)).length}</span>,
              <span key="l" className="line-clamp-1 max-w-[260px] text-[12.5px] text-text-3">{last ? last.text : "—"}</span>,
            ],
          };
        })}
        empty="Aucun rookie. Les agents au grade Rookie apparaissent ici."
      />
    </>
  );
}
