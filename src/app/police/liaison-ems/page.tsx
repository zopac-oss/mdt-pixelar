import type { Metadata } from "next";
import { DemoNotice } from "@/components/DemoNotice";
import { emsCases, formatDateTime, fullName, getCitizen } from "@/lib/data/demo";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../registry/_cells";

export const metadata: Metadata = { title: "Liaison EMS" };

export default function EmsPage() {
  return (
    <>
      <PageHeader title="Liaison EMS" description="Les personnes prises en charge par les EMS, et si elles peuvent être entendues." />
      <DemoNotice />
      <DataTable
        searchPlaceholder="Patient, blessure ou médecin"
        filters={["En soins", "Hospitalisé", "Sorti"]}
        columns={[{ label: "Patient" }, { label: "Blessures" }, { label: "Lieu" }, { label: "Médecin" }, { label: "Audition" }, { label: "Prise en charge" }, { label: "État", align: "right" }]}
        rows={emsCases.map((m) => {
          const c = getCitizen(m.citizenId);
          return {
            id: m.id,
            filter: m.status,
            search: `${c ? fullName(c) : ""} ${m.injuries} ${m.medic}`,
            cells: [
              <CitizenLink key="c" id={m.citizenId} name={c ? fullName(c) : undefined} link={false} />,
              m.injuries,
              m.place,
              m.medic,
              m.canBeHeard ? <Badge key="a" tone="ok">Possible</Badge> : <Badge key="a" tone="danger">Pas encore</Badge>,
              <span key="d" className="tabular whitespace-nowrap">{formatDateTime(m.date)}</span>,
              <Badge key="s" tone={m.status === "Sorti" ? "neutral" : m.status === "Hospitalisé" ? "warn" : "accent"}>{m.status}</Badge>,
            ],
          };
        })}
      />
    </>
  );
}
