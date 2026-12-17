import type { Metadata } from "next";
import { directory, formatDateTime, listGroups, listReports, listSimple, nowIso } from "@/lib/data";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";
import { RowDelete } from "../RowDelete";
import { removeEntry } from "../actions";
import { Badge, PageHeader } from "@/components/ui";
import { EvidenceActions } from "./EvidenceActions";
import { EVIDENCE_LOCK_MS, evidenceLocked, evidenceLog } from "./model";
import { SeizureTabs } from "../SeizureTabs";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../_cells";
import { EntryForm } from "../EntryForm";
import { citizenOptions } from "../options";
import { SIMPLE } from "../simple";

export const metadata: Metadata = { title: "Photos preuves" };
const STATUS = SIMPLE.evidence.statuses;

export default async function EvidencePage() {
  const [rows, dir, reports, groups, me, now] = await Promise.all([listSimple("evidence"), directory(), listReports(), listGroups(), requireMe(), nowIso()]);
  const canDelete = await can(me, "/police/registry/seizures", "admin", isHighRank(me));
  const byNumber = new Map(reports.map((r) => [r.number, r.id]));
  return (
    <>
      <PageHeader title="Saisies & preuves" description="Photos reliées à un rapport ou à un citoyen."
        actions={
        <EntryForm
          kind="evidence"
          button="Ajouter une preuve"
          title="Nouvelles preuves"
          citizens={citizenOptions(dir)}
          fields={[
            { name: "title", label: "Titre", type: "text", required: true, placeholder: "Ex. Arme retrouvée dans le coffre" },
            { name: "url", label: "Photos", type: "photos", required: true },
            { name: "report", label: "Rapport lié", type: "text", placeholder: "RA-2026-0001" },
            { name: "citizen", label: "Citoyen lié", type: "citizen" },
            // Une preuve liée à un groupuscule apparaît dans l'onglet Photos de ses dossiers d'enquête
            { name: "group", label: "Groupuscule lié", type: "select", options: groups.map((g) => g.name) },
            { name: "note", label: "Note", type: "textarea" },
          ]}
        />
        }
        />
      <SeizureTabs current="evidence" />
      <DataTable
        searchPlaceholder="Titre, rapport ou citoyen"
        filters={STATUS}
        columns={[{ label: "Photo" }, { label: "Titre" }, { label: "Rapport" }, { label: "Citoyen" }, { label: "Ajoutée" }, { label: "Statut", align: "right" }]}
        rows={rows.map((e) => {
          const reportId = e.report ? byNumber.get(e.report) : undefined;
          return {
            id: e.id,
            agent: dir.agentName(e.createdBy),
            filter: e.status,
            search: `${e.title} ${e.report ?? ""} ${e.citizen ? dir.citizenName(e.citizen) : ""}`,
            cells: [
              <details key="i" className="relative z-[1]">
                <summary className="cursor-pointer list-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={e.url} alt={e.title ?? "Preuve"} className="h-10 w-14 rounded-sm border border-line object-cover" />
                </summary>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={e.url} alt="" className="absolute top-12 left-0 z-10 w-[420px] max-w-none rounded-md border border-line-strong shadow-2xl" />
              </details>,
              <span key="t" className={e.status === "Invalidée" ? "text-text-3 line-through" : "font-medium"}>{e.title}</span>,
              reportId ? (
                <a key="r" href={`/police/registry/arrest-reports/${reportId}`} className="ident relative z-[1] text-accent-ink hover:underline">{e.report}</a>
              ) : (
                <span key="r" className="ident text-text-3">{e.report ?? "—"}</span>
              ),
              <CitizenLink key="c" id={e.citizen} name={e.citizen ? dir.citizenName(e.citizen) : undefined} />,
              <span key="d" className="text-[12.5px] text-text-3">{formatDateTime(e.createdAt)}<br />{dir.agentName(e.createdBy)}</span>,
              <div key="s" className="flex items-center justify-end gap-2">
                <Badge tone={e.status === "Invalidée" ? "danger" : e.status === "Archivée" ? "neutral" : "ok"}>{e.status}</Badge>
                <EvidenceActions
                  id={e.id}
                  title={e.title ?? "Preuve"}
                  note={e.note}
                  status={e.status}
                  mine={e.createdBy === me.username}
                  locked={evidenceLocked(e, now)}
                  until={formatDateTime(new Date(new Date(e.createdAt).getTime() + EVIDENCE_LOCK_MS).toISOString())}
                  trail={[
                    { label: "Déposée", who: dir.agentName(e.createdBy), when: formatDateTime(e.createdAt) },
                    ...evidenceLog(e).map((x) => ({ label: x.kind, who: dir.agentName(x.by), when: formatDateTime(x.at), reason: x.reason })),
                  ]}
                />
                {canDelete && <RowDelete action={removeEntry.bind(null, "evidence", e.id)} label="cette preuve" />}
              </div>,
            ],
          };
        })}
        empty="Aucune preuve enregistrée."
      />
    </>
  );
}
