import type { Metadata } from "next";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { formatDateTime } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { list } from "@/lib/store";
import { showWhen } from "@/lib/when";
import { RowDelete } from "../registry/RowDelete";
import { canCreateCeremony, canDecide } from "./access";
import { deleteCeremony } from "./actions";
import { CreateForm } from "./CreateForm";
import { CEREMONY_PAGE, progress, type Ceremony } from "./types";

export const metadata: Metadata = { title: "Cérémonie" };

export default async function CeremoniesPage() {
  const me = await requireMe();
  const [all, create] = await Promise.all([list<Ceremony>("ceremony"), canCreateCeremony(me)]);
  const rows = all.sort((a, b) => (b.date ?? b.createdAt).localeCompare(a.date ?? a.createdAt));
  const deletable = new Set((await Promise.all(rows.map(async (c) => ((await canDecide(me, c)) ? c.id : null)))).filter(Boolean));
  const anyDelete = deletable.size > 0;
  return (
    <>
      <PageHeader
        title="Cérémonie"
        description="Fiches de cérémonie : chaque superviseur et membre du Command Staff donne son avis sur chaque agent, puis la décision finale est rendue."
        actions={create ? <CreateForm /> : undefined}
      />
      <DataTable
        searchPlaceholder="Nom de la cérémonie"
        filters={["Ouverte", "Clôturée"]}
        columns={[{ label: "Cérémonie" }, { label: "Date" }, { label: "Avis donnés" }, { label: "Décisions" }, { label: "Par" }, { label: "Statut", align: "right" }, ...(anyDelete ? [{ label: "", className: "w-10" }] : [])]}
        rows={rows.map((c) => {
          const p = progress(c);
          return {
            id: c.id,
            href: `${CEREMONY_PAGE}/${c.id}`,
            filter: c.status,
            search: `${c.title} ${c.createdBy}`,
            date: c.date ?? c.createdAt,
            cells: [
              <span key="t" className="font-medium">{c.title}</span>,
              <span key="d" className="ident text-[12.5px] text-text-2">{c.date ? showWhen(c.date) : formatDateTime(c.createdAt)}</span>,
              <span key="a" className="tabular text-[13px] text-text-2">{p.given} / {p.expected}</span>,
              <span key="x" className="tabular text-[13px] text-text-2">{p.decided} / {c.rows.length}</span>,
              <span key="b" className="text-[12.5px] text-text-3">{c.createdBy}</span>,
              <Badge key="s" tone={c.status === "Ouverte" ? "accent" : "neutral"}>{c.status}</Badge>,
              ...(anyDelete ? [deletable.has(c.id) ? <RowDelete key="r" action={deleteCeremony.bind(null, c.id, false)} label="cette fiche de cérémonie" /> : <span key="r" />] : []),
            ],
          };
        })}
        empty={create ? "Aucune cérémonie. « Nouvelle cérémonie » crée la première fiche." : "Aucune cérémonie pour l'instant."}
      />
    </>
  );
}
