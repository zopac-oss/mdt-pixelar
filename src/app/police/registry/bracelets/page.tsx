import type { Metadata } from "next";
import { formatDateTime, fullName, getCitizen, listBracelets } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { NoticeButton } from "@/components/NoticeButton";
import { CitizenLink } from "../_cells";

export const metadata: Metadata = { title: "Bracelets" };

export default function BraceletsPage() {
  return (
    <>
      <PageHeader title="Bracelets électroniques" description="Une seule pose active par personne. Un bracelet arrivé à son terme se termine tout seul." actions={<NoticeButton variant="primary">Poser un bracelet</NoticeButton>} />
      <DataTable
        searchPlaceholder="Nom du citoyen"
        filters={["Actif", "Terminé"]}
        columns={[{ label: "Citoyen" }, { label: "Début" }, { label: "Fin" }, { label: "Statut", align: "right" }]}
        rows={listBracelets().map((b) => {
          const c = getCitizen(b.citizenId);
          return {
            id: b.id,
            filter: b.status,
            search: c ? fullName(c) : "",
            cells: [
              <CitizenLink key="c" id={b.citizenId} />,
              <span key="s" className="tabular">{formatDateTime(b.startedAt)}</span>,
              <span key="e" className="tabular">{formatDateTime(b.endsAt)}</span>,
              <Badge key="b" tone={b.status === "Actif" ? "warn" : "neutral"}>{b.status}</Badge>,
            ],
          };
        })}
      />
    </>
  );
}
