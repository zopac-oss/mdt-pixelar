import type { Metadata } from "next";
import Link from "next/link";
import { Printer } from "lucide-react";
import { directory, formatDateTime, listSimple } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";
import { SIMPLE } from "../simple";
import { summonsFields } from "../specs";

export const metadata: Metadata = { title: "Convocations" };
const STATUS = SIMPLE.summons.statuses;

export default async function SummonsPage() {
  const [rows, dir] = await Promise.all([listSimple("summons"), directory()]);
  return (
    <>
      <PageHeader title="Convocations" description="Les citoyens convoqués au poste : motif, date et suite donnée. Chaque convocation s'imprime." />
      <div className="mb-6 flex">
        <EntryForm kind="summons" button="Écrire une convocation" title="Nouvelle convocation" citizens={citizenOptions(dir)} fields={summonsFields()} />
      </div>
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
            <Link key="p" href={`/police/registry/convocations/${e.id}`} className="btn btn-ghost h-8 px-3 text-[12.5px]">
              <Printer aria-hidden className="size-3.5" /> Imprimer
            </Link>,
            <StatusSelect key="s" kind="summons" id={e.id} status={e.status} options={STATUS} />,
          ],
        }))}
        empty="Aucune convocation."
      />
    </>
  );
}
