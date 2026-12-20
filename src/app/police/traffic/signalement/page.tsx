import type { Metadata } from "next";
import { formatDateTime } from "@/lib/data";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Input, Select, Textarea } from "@/components/form";
import { DataTable } from "@/components/DataTable";
import { Plate } from "../../registry/_cells";
import { AutoSubmitSelect } from "../../academy/AutoSubmit";
import { deleteTdReport, reportVehicle, setReportStatus } from "../actions";
import { RowDelete } from "../../registry/RowDelete";
import { commands, requireMe } from "@/lib/me";

import { listTdReports } from "../data";
import { REPORT_REASONS, REPORT_STATUS } from "../model";
import { PlateList } from "../Plates";

export const metadata: Metadata = { title: "Signaler un véhicule" };

export default async function ReportVehiclePage() {
  const [reports, me] = await Promise.all([listTdReports(), requireMe()]);
  const canDelete = commands(me, "Traffic Division");
  // Une ligne par plaque : le signalement le plus récent, et un dossier dès qu'il y en a plusieurs
  const byPlate = new Map<string, typeof reports>();
  for (const r of reports) byPlate.set(r.plate, [...(byPlate.get(r.plate) ?? []), r]);
  const rows = [...byPlate.values()].map((all) => ({ r: all[0], all }));
  return (
    <>
      <PageHeader title="Signaler un véhicule" description="Un véhicule volé, recherché ou dangereux. Une ligne par plaque : cliquer ouvre le dossier du véhicule (tous ses signalements, incidents, saisies, sabots et tickets)." />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <DataTable
          searchPlaceholder="Plaque, modèle ou lieu"
          filters={[...REPORT_STATUS]}
          columns={[{ label: "Dernier signalement" }, { label: "Plaque" }, { label: "Véhicule" }, { label: "Motif et lieu" }, { label: "Statut", align: "right" }, ...(canDelete ? [{ label: "", className: "w-10" }] : [])]}
          rows={rows.map(({ r, all }) => ({
            id: r.id,
            href: `/police/traffic/signalement/${r.plate}`,
            filter: r.status,
            search: all.map((x) => `${x.plate} ${x.model ?? ""} ${x.color ?? ""} ${x.place ?? ""} ${x.reason}`).join(" "),
            cells: [
              <span key="d" className="text-[12.5px] text-text-2">{formatDateTime(r.createdAt)}<span className="block text-text-3">{r.by}</span></span>,
              <span key="p" className="flex flex-col items-start gap-1">
                <Plate>{r.plate}</Plate>
                {all.length > 1 && <Badge tone="warn">Dossier · {all.length}</Badge>}
              </span>,
              <span key="v" className="text-[13px]">{[r.model, r.color].filter(Boolean).join(" · ") || "—"}</span>,
              <span key="m" title={r.details}>{r.reason}<span className="block text-[12.5px] text-text-2">{r.place ?? "Lieu non précisé"}</span></span>,
              <form key="s" action={setReportStatus} className="relative z-[1]">
                <input type="hidden" name="id" value={r.id} />
                <AutoSubmitSelect label={`Statut de ${r.plate}`} name="status" value={r.status} options={REPORT_STATUS} placeholder="Statut" />
              </form>,
              ...(canDelete ? [<span key="x" className="relative z-[1]"><RowDelete action={deleteTdReport.bind(null, r.id)} label={`le dernier signalement de ${r.plate}`} /></span>] : []),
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
