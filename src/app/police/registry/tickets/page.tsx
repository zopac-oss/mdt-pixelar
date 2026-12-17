import type { Metadata } from "next";
import { directory, formatDateTime, getCharge, listSimple } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink, Plate, PrintLink } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";
import { SIMPLE } from "../simple";
import { ticketFields } from "../specs";

import { RowDelete } from "../RowDelete";
import { removeEntry } from "../actions";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";

export const metadata: Metadata = { title: "Tickets routiers" };
const STATUS = SIMPLE.ticket.statuses;

export default async function TicketsPage() {
  const [rows, dir, me] = await Promise.all([listSimple("ticket"), directory(), requireMe()]);
  const canDelete = await can(me, "/police/registry/tickets", "admin", isHighRank(me));
  return (
    <>
      <PageHeader title="Tickets routiers" description="Contraventions remises en main propre."
        actions={
        <EntryForm kind="ticket" button="Écrire un ticket" title="Nouveau ticket routier" citizens={citizenOptions(dir)} fields={ticketFields()} />
        }
        />
      <DataTable
        searchPlaceholder="Contrevenant, infraction, plaque ou lieu"
        filters={STATUS}
        columns={[{ label: "Contrevenant" }, { label: "Infraction" }, { label: "Montant", align: "right" }, { label: "Plaque" }, { label: "Lieu" }, { label: "Date" }, { label: "Statut", align: "right" }, { label: "", className: canDelete ? "w-20" : "w-10" }]}
        rows={rows.map((e) => {
          const ch = getCharge(e.charge ?? "");
          return {
            id: e.id,
            agent: dir.agentName(e.createdBy),
            filter: e.status,
            search: `${dir.citizenName(e.citizen ?? "")} ${ch?.label ?? ""} ${e.plate ?? ""} ${e.place}`,
            cells: [
              <CitizenLink key="c" id={e.citizen} name={e.citizen ? dir.citizenName(e.citizen) : undefined} />,
              ch?.label ?? e.charge,
              <span key="m" className="tabular">{ch ? `${ch.fine.toLocaleString("fr-FR")} $` : "—"}</span>,
              e.plate ? <Plate key="p">{e.plate}</Plate> : <span key="p" className="text-text-3">—</span>,
              e.place,
              <span key="d" className="tabular whitespace-nowrap">{formatDateTime(e.createdAt)}</span>,
              <StatusSelect key="s" kind="ticket" id={e.id} status={e.status} options={STATUS} />,
              <span key="p" className="flex items-center justify-end gap-1">
<PrintLink href={`/police/registry/imprimer/ticket/${e.id}`} />
              {canDelete && <RowDelete action={removeEntry.bind(null, "ticket", e.id)} label="ce ticket" />}
            </span>,
            ],
          };
        })}
        empty="Aucun ticket routier."
      />
    </>
  );
}
