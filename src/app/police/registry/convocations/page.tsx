import type { Metadata } from "next";
import Link from "next/link";
import { Printer } from "lucide-react";
import { directory, formatDateTime, listSimple, nowIso } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";
import { SIMPLE, summonsStatus, type SimpleEntry } from "../simple";
import { summonsFields } from "../specs";
import { RowDelete } from "../RowDelete";
import { removeEntry } from "../actions";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";

export const metadata: Metadata = { title: "Convocations" };
const STATUS = SIMPLE.summons.statuses;

export default async function SummonsPage() {
  const [all, dir, me, now] = await Promise.all([listSimple("summons"), directory(), requireMe(), nowIso()]);
  // Une convocation dont l'heure est dépassée s'affiche « Passée » : l'agent indique ensuite si elle a été honorée
  const rows = all.map((e): SimpleEntry => ({ ...e, status: summonsStatus(e, now) }));
  const canDelete = await can(me, "/police/registry/convocations", "admin", isHighRank(me));
  return (
    <>
      <PageHeader title="Convocations" description="Citoyens convoqués au poste. Une fois l'heure passée, indiquez si le citoyen s'est présenté."
        actions={
        <EntryForm kind="summons" button="Écrire une convocation" title="Nouvelle convocation" citizens={citizenOptions(dir)} fields={summonsFields()} />
        }
        />
      <DataTable
        searchPlaceholder="Citoyen, motif ou lieu"
        filters={STATUS}
        columns={[{ label: "Citoyen" }, { label: "Motif" }, { label: "Rendez-vous" }, { label: "Lieu" }, { label: "Par" }, { label: "" }, { label: "Statut", align: "right" }]}
        rows={rows.map((e) => ({
          id: e.id,
          agent: dir.agentName(e.createdBy),
          filter: e.status,
          search: `${dir.citizenName(e.citizen ?? "")} ${e.reason} ${e.place}`,
          cells: [
            <CitizenLink key="c" id={e.citizen} name={e.citizen ? dir.citizenName(e.citizen) : undefined} />,
            <span key="r" className="line-clamp-2">{e.reason}</span>,
            <span key="a" className="tabular whitespace-nowrap">{e.at ? formatDateTime(new Date(e.at).toISOString()) : "—"}</span>,
            e.place,
            e.createdBy,
            <span key="p" className="flex items-center gap-1">
              <Link href={`/police/registry/convocations/${e.id}`} className="btn btn-ghost h-8 px-3 text-[12.5px]">
                <Printer aria-hidden className="size-3.5" /> Imprimer
              </Link>
              {canDelete && <RowDelete action={removeEntry.bind(null, "summons", e.id)} label="cette convocation" />}
            </span>,
            <StatusSelect key="s" kind="summons" id={e.id} status={e.status} options={STATUS} />,
          ],
        }))}
        empty="Aucune convocation."
      />
    </>
  );
}
