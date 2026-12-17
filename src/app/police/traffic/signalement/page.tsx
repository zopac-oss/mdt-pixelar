import type { Metadata } from "next";
import { formatDateTime } from "@/lib/data";
import { PageHeader, Panel } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Input, Select, Textarea } from "@/components/form";
import { DataTable } from "@/components/DataTable";
import { Plate } from "../../registry/_cells";
import { AutoSubmitSelect } from "../../academy/AutoSubmit";
import { deleteTdReport, reportVehicle, setReportStatus } from "../actions";
import { RowDelete } from "../../registry/RowDelete";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";

import { listTdReports } from "../data";
import { REPORT_REASONS, REPORT_STATUS } from "../model";
import { PlateList } from "../Plates";

export const metadata: Metadata = { title: "Signaler un véhicule" };

export default async function ReportVehiclePage() {
  const [reports, me] = await Promise.all([listTdReports(), requireMe()]);
  const canDelete = await can(me, "/police/traffic/signalement", "admin", isHighRank(me));
  return (
    <>
      <PageHeader title="Signaler un véhicule" description="Un véhicule volé, recherché ou dangereux. Le modèle et la couleur sont repris du registre si la plaque y est." />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <DataTable
          searchPlaceholder="Plaque, modèle ou lieu"
          filters={[...REPORT_STATUS]}
          columns={[{ label: "Date" }, { label: "Plaque" }, { label: "Véhicule" }, { label: "Motif" }, { label: "Lieu" }, { label: "Signalé par" }, { label: "Statut", align: "right" }, ...(canDelete ? [{ label: "", className: "w-10" }] : [])]}
          rows={reports.map((r) => ({
            id: r.id,
            filter: r.status,
            search: `${r.plate} ${r.model ?? ""} ${r.color ?? ""} ${r.place ?? ""} ${r.reason}`,
            cells: [
              <span key="d" className="ident text-[12.5px] text-text-2">{formatDateTime(r.createdAt)}</span>,
              <Plate key="p">{r.plate}</Plate>,
              <span key="v" className="text-[13px]">{[r.model, r.color].filter(Boolean).join(" · ") || "—"}</span>,
              <span key="m" title={r.details}>{r.reason}</span>,
              <span key="l" className="text-[13px] text-text-2">{r.place ?? "—"}</span>,
              <span key="b" className="text-[12.5px] text-text-3">{r.by}</span>,
              <form key="s" action={setReportStatus}>
                <input type="hidden" name="id" value={r.id} />
                <AutoSubmitSelect label={`Statut de ${r.plate}`} name="status" value={r.status} options={REPORT_STATUS} placeholder="Statut" />
              </form>,
              ...(canDelete ? [<RowDelete key="x" action={deleteTdReport.bind(null, r.id)} label={`le signalement de ${r.plate}`} />] : []),
            ],
          }))}
          empty="Aucun véhicule signalé."
        />
        <Panel title="Nouveau signalement">
          <ActionForm action={reportVehicle} submit="Signaler" reset className="space-y-4 p-5">
            <Input label="Plaque" name="plate" required list="td-plates" placeholder="Ex. 12ABC345" maxLength={9} autoComplete="off" className="font-mono uppercase" />
            <PlateList />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Modèle" name="model" placeholder="Si hors registre" />
              <Input label="Couleur" name="color" />
            </div>
            <Select label="Motif" name="reason" required options={REPORT_REASONS} />
            <Input label="Lieu" name="place" placeholder="Ex. Route 68" />
            <Textarea label="Précisions" name="details" />
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
