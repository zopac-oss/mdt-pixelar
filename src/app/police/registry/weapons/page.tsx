import type { Metadata } from "next";
import { fullName, getCitizen, listWeapons } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { NoticeButton } from "@/components/NoticeButton";
import { CitizenLink } from "../_cells";

export const metadata: Metadata = { title: "Armes" };

export default function WeaponsPage() {
  return (
    <>
      <PageHeader title="Registre des armes" description="Une arme saisie dans un rapport passe automatiquement au statut « Saisie »." actions={<NoticeButton variant="primary">Déclarer une arme</NoticeButton>} />
      <DataTable
        searchPlaceholder="Numéro de série, modèle ou propriétaire"
        filters={["Déclarée", "Saisie", "Volée"]}
        columns={[{ label: "N° de série" }, { label: "Modèle" }, { label: "Catégorie" }, { label: "Propriétaire" }, { label: "Statut", align: "right" }]}
        rows={listWeapons().map((w) => {
          const o = w.ownerId ? getCitizen(w.ownerId) : undefined;
          return {
            id: w.serial,
            filter: w.status,
            search: `${w.serial} ${w.model} ${o ? fullName(o) : ""}`,
            cells: [
              <span key="s" className="font-mono">{w.serial}</span>,
              w.model,
              w.category,
              <CitizenLink key="o" id={w.ownerId} />,
              <Badge key="b" tone={w.status === "Déclarée" ? "ok" : "danger"}>{w.status}</Badge>,
            ],
          };
        })}
      />
    </>
  );
}
