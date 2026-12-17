import type { Metadata } from "next";
import { directory, formatDateTime, listSimple, nowIso } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink, PrintLink } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";
import { prisonEnd, SIMPLE } from "../simple";
import { prisonFields, reportOptions } from "../specs";
import { listReports } from "@/lib/data";

import { RowDelete } from "../RowDelete";
import { removeEntry } from "../actions";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";

export const metadata: Metadata = { title: "Prison fédérale" };
const STATUS = SIMPLE.prison.statuses;

export default async function PrisonPage() {
  const [rows, dir, now, me] = await Promise.all([listSimple("prison"), directory(), nowIso(), requireMe()]);
  const canDelete = await can(me, "/police/registry/prison", "admin", isHighRank(me));
  return (
    <>
      <PageHeader title="Prison fédérale" description="Peines longues purgées à Bolingbroke."
        actions={
        <EntryForm kind="prison" button="Incarcérer" title="Nouvelle incarcération" citizens={citizenOptions(dir)} fields={prisonFields(undefined, reportOptions((await listReports()).filter((r) => r.status !== "Brouillon")))} />
        }
        />
      <DataTable
        searchPlaceholder="Détenu, motif ou rapport"
        filters={STATUS}
        columns={[{ label: "Détenu" }, { label: "Motif" }, { label: "Rapport" }, { label: "Entrée" }, { label: "Sortie prévue" }, { label: "Statut", align: "right" }, { label: "", className: canDelete ? "w-20" : "w-10" }]}
        rows={rows.map((e) => {
          const end = prisonEnd(e);
          const status = e.status === "Incarcéré" && end <= now ? "Libéré" : e.status;
          return {
            id: e.id,
            agent: dir.agentName(e.createdBy),
            filter: status,
            search: `${dir.citizenName(e.citizen ?? "")} ${e.reason} ${e.report ?? ""}`,
            cells: [
              <CitizenLink key="c" id={e.citizen} name={e.citizen ? dir.citizenName(e.citizen) : undefined} />,
              <span key="r" className="line-clamp-2">{e.reason}</span>,
              <span key="ra" className="font-mono text-[12.5px]">{e.report ?? "—"}</span>,
              <span key="s" className="tabular whitespace-nowrap">{formatDateTime(e.createdAt)}</span>,
              <span key="e" className="tabular whitespace-nowrap">{formatDateTime(end)} · {e.days} j</span>,
              status === "Incarcéré" ? (
                <StatusSelect key="b" kind="prison" id={e.id} status={status} options={STATUS} />
              ) : (
                <Badge key="b" tone={status === "Évadé" ? "danger" : "neutral"}>{status}</Badge>
              ),
              <span key="p" className="flex items-center justify-end gap-1">
<PrintLink href={`/police/registry/imprimer/prison/${e.id}`} />
              {canDelete && <RowDelete action={removeEntry.bind(null, "prison", e.id)} label="cette incarcération" />}
            </span>,
            ],
          };
        })}
        empty="Personne en prison fédérale."
      />
    </>
  );
}
