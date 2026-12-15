import type { Metadata } from "next";
import { DemoNotice } from "@/components/DemoNotice";
import { companies, fullName, getCitizen } from "@/lib/data/demo";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { NoticeButton } from "@/components/NoticeButton";
import { CitizenLink, Plate } from "../_cells";

export const metadata: Metadata = { title: "Entreprises" };

export default function CompaniesPage() {
  return (
    <>
      <PageHeader title="Entreprises" description="Séparées des citoyens, avec leurs véhicules." actions={<NoticeButton variant="primary">Ajouter une entreprise</NoticeButton>} />
      <DemoNotice />
      <DataTable
        searchPlaceholder="Nom, secteur ou gérant"
        columns={[{ label: "Entreprise" }, { label: "Secteur" }, { label: "Quartier" }, { label: "Gérant" }, { label: "Employés", align: "right" }, { label: "Véhicules", align: "right" }]}
        rows={companies.map((e) => {
          const o = getCitizen(e.ownerId);
          return {
            id: e.id,
            search: `${e.name} ${e.sector} ${e.district} ${o ? fullName(o) : ""}`,
            cells: [
              <span key="n" className="font-medium">{e.name}</span>,
              e.sector,
              e.district,
              <CitizenLink key="o" id={e.ownerId} name={o ? fullName(o) : undefined} link={false} />,
              <span key="e" className="tabular">{e.employees}</span>,
              e.plates.length ? <span key="p" className="flex justify-end gap-1">{e.plates.map((p) => <Plate key={p}>{p}</Plate>)}</span> : <span key="p" className="text-text-3">—</span>,
            ],
          };
        })}
      />
    </>
  );
}
