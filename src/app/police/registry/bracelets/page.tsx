import type { Metadata } from "next";
import { directory, formatDateTime, listBracelets, nowIso } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink, PrintLink } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";
import { braceletFields } from "../specs";

export const metadata: Metadata = { title: "Bracelets électroniques" };

export default async function BraceletsPage() {
  const [rows, dir, now] = await Promise.all([listBracelets(), directory(), nowIso()]);
  return (
    <>
      <PageHeader title="Bracelets électroniques" description="Une seule pose active par personne."
        actions={
        <EntryForm
          kind="bracelet"
          button="Poser un bracelet"
          title="Nouvelle pose"
          citizens={citizenOptions(dir)}
          fields={braceletFields()}
        />
        }
        />
      <DataTable
        searchPlaceholder="Citoyen"
        filters={["Actif", "Terminé"]}
        columns={[{ label: "Citoyen" }, { label: "N° de série" }, { label: "Motifs", className: "max-w-[280px]" }, { label: "Début" }, { label: "Fin" }, { label: "Statut", align: "right" }, { label: "", className: "w-10" }]}
        rows={rows.map((b) => {
          const status = b.status === "Actif" && b.endsAt > now ? "Actif" : "Terminé";
          return {
            id: b.id,
            filter: status,
            search: `${dir.citizenName(b.citizenId)} ${b.serial ?? ""} ${b.reason ?? ""}`,
            cells: [
              <CitizenLink key="c" id={b.citizenId} name={dir.citizenName(b.citizenId)} />,
              <span key="n" className="font-mono text-[13px]">{b.serial ?? "—"}</span>,
              <span key="r" className="line-clamp-2 text-[13px] text-text-2">{b.reason ?? "—"}</span>,
              <span key="s" className="tabular">{formatDateTime(b.startedAt)}</span>,
              <span key="e" className="tabular">{formatDateTime(b.endsAt)}</span>,
              status === "Actif" ? (
                <StatusSelect key="b" kind="bracelet" id={b.id} status="Actif" options={["Actif", "Terminé"]} />
              ) : (
                <Badge key="b" tone="neutral">Terminé</Badge>
              ),
              <PrintLink key="p" href={`/police/registry/imprimer/bracelet/${b.id}`} />,
            ],
          };
        })}
        empty="Aucun bracelet posé."
      />
    </>
  );
}
