import type { Metadata } from "next";
import Link from "next/link";
import { directory, formatDateTime, listBracelets, listReports, nowIso } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink, PrintLink } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";
import { braceletFields, reportOptions } from "../specs";

import { RowDelete } from "../RowDelete";
import { checkInBracelet, removeEntry } from "../actions";
import { braceletCheck } from "./checkin";
import { CheckInButton } from "./CheckInButton";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";

export const metadata: Metadata = { title: "Bracelets électroniques" };

export default async function BraceletsPage() {
  const [rows, dir, now, me, reports] = await Promise.all([listBracelets(), directory(), nowIso(), requireMe(), listReports()]);
  const filed = reports.filter((r) => r.status !== "Brouillon");
  const reportId = new Map(reports.map((r) => [r.number, r.id]));
  const canDelete = await can(me, "/police/registry/bracelets", "admin", isHighRank(me));
  return (
    <>
      <PageHeader title="Bracelets électroniques" description="Une seule pose active par personne. Pointage : vert moins de 12 h, orange moins de 24 h, rouge au-delà."
        actions={
        <EntryForm
          kind="bracelet"
          button="Poser un bracelet"
          title="Nouvelle pose"
          citizens={citizenOptions(dir)}
          fields={braceletFields(undefined, reportOptions(filed))}
        />
        }
        />
      <DataTable
        searchPlaceholder="Citoyen"
        filters={["Actif", "Terminé"]}
        columns={[{ label: "Citoyen" }, { label: "N° de série" }, { label: "Motifs", className: "max-w-[200px]" }, { label: "Rapport lié" }, { label: "Période" }, { label: "Pointage" }, { label: "Statut", align: "right" }, { label: "", className: canDelete ? "w-20" : "w-10" }]}
        rows={rows.map((b) => {
          const status = b.status === "Actif" && b.endsAt > now ? "Actif" : "Terminé";
          return {
            id: b.id,
            filter: status,
            search: `${dir.citizenName(b.citizenId)} ${b.serial ?? ""} ${b.reason ?? ""} ${b.report ?? ""}`,
            cells: [
              <CitizenLink key="c" id={b.citizenId} name={dir.citizenName(b.citizenId)} />,
              <span key="n" className="font-mono text-[13px]">{b.serial ?? "—"}</span>,
              <span key="r" className="line-clamp-2 text-[13px] text-text-2">{b.reason ?? "—"}</span>,
              b.report && reportId.has(b.report) ? (
                <Link key="ra" href={`/police/registry/arrest-reports/${reportId.get(b.report)}`} className="font-mono text-[12.5px] text-accent hover:underline">{b.report}</Link>
              ) : (
                <span key="ra" className="font-mono text-[12.5px]">{b.report ?? "—"}</span>
              ),
              <span key="s" className="tabular block text-[12.5px] leading-snug">
                {formatDateTime(b.startedAt)}
                <span className="block text-text-3">au {formatDateTime(b.endsAt)}</span>
              </span>,
              status === "Actif" ? (
                <span key="pt" className="flex items-center gap-2">
                  <Badge tone={braceletCheck(b, now).tone}>{braceletCheck(b, now).label}</Badge>
                  <CheckInButton action={checkInBracelet.bind(null, b.id)} />
                </span>
              ) : (
                <span key="pt" className="tabular text-[12.5px] text-text-3">{b.checkIns?.length ? `Dernier : ${formatDateTime(b.checkIns.at(-1)!)}` : "—"}</span>
              ),
              status === "Actif" ? (
                <StatusSelect key="b" kind="bracelet" id={b.id} status="Actif" options={["Actif", "Terminé"]} />
              ) : (
                <Badge key="b" tone="neutral">Terminé</Badge>
              ),
              <span key="p" className="flex items-center justify-end gap-1">
<PrintLink href={`/police/registry/imprimer/bracelet/${b.id}`} />
              {canDelete && <RowDelete action={removeEntry.bind(null, "bracelet", b.id)} label="ce bracelet" />}
            </span>,
            ],
          };
        })}
        empty="Aucun bracelet posé."
      />
    </>
  );
}
