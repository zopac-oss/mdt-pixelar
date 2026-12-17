import { Suspense } from "react";
import type { Metadata } from "next";
import { directory, formatDateTime, listSimple } from "@/lib/data";
import { Gate } from "@/components/Gate";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { EntryForm, StatusSelect } from "../registry/EntryForm";
import { SANCTION_TYPES, SIMPLE } from "../registry/simple";
import { showWhen } from "@/lib/when";

export const metadata: Metadata = { title: "Convocations et sanctions" };
const STATUS = SIMPLE.sanction.statuses;

async function Sanctions() {
  const [rows, dir] = await Promise.all([listSimple("sanction"), directory()]);
  return (
    <>
      <PageHeader title="Convocations et sanctions" description="Le disciplinaire des agents."
        actions={
        <EntryForm
          kind="sanction"
          button="Convoquer ou sanctionner"
          title="Nouvelle convocation ou sanction"
          citizens={[]}
          fields={[
            { name: "agent", label: "Agent", type: "select", required: true, options: dir.agents.map((a) => `${a.matricule} | ${a.firstName} ${a.lastName}`) },
            { name: "type", label: "Type", type: "select", required: true, options: SANCTION_TYPES },
            { name: "date", label: "Date de convocation", type: "datetime-local", hint: "L'agent est prévenu par une notification." },
            { name: "place", label: "Lieu", type: "text", placeholder: "Ex. Bureau du Captain" },
            { name: "reason", label: "Motif", type: "textarea", required: true },
          ]}
        />
        }
        />
      <DataTable
        searchPlaceholder="Agent, type ou motif"
        filters={STATUS}
        columns={[{ label: "Date" }, { label: "Agent" }, { label: "Type" }, { label: "Motif" }, { label: "Par" }, { label: "Statut", align: "right" }]}
        rows={rows.map((r) => ({
          id: r.id,
          agent: dir.agentName(r.createdBy),
          filter: r.status,
          search: `${r.agent} ${r.type} ${r.reason}`,
          cells: [
            <span key="d" className="ident text-[12.5px] text-text-2">{formatDateTime(r.createdAt)}</span>,
            <span key="a" className="font-medium">{r.agent}</span>,
            <span key="t">{r.type}{r.date && <span className="block text-[12px] text-text-3">{showWhen(r.date)}{r.place ? ` · ${r.place}` : ""}</span>}</span>,
            <span key="m" className="line-clamp-2 max-w-[320px] text-[13px] text-text-2">{r.reason}</span>,
            <span key="b" className="text-[12.5px] text-text-3">{r.createdBy}</span>,
            <StatusSelect key="s" kind="sanction" id={r.id} status={r.status} options={STATUS} />,
          ],
        }))}
        empty="Aucune convocation ni sanction."
      />
    </>
  );
}

export default function SanctionsPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">
        <Sanctions />
      </Gate>
    </Suspense>
  );
}
