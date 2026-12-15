import type { Metadata } from "next";
import { activeWarrants, DEMO_NOW, listCitizens, ageAt, formatDate } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { CitizenTable } from "./CitizenTable";

export const metadata: Metadata = { title: "Citoyens" };

export default function CitizensPage() {
  const wanted = new Set(activeWarrants().map((w) => w.citizenId));
  const rows = listCitizens().map((c) => ({
    id: c.id,
    name: `${c.lastName} ${c.firstName}`,
    search: `${c.firstName} ${c.lastName} ${c.phone ?? ""} ${c.job ?? ""}`,
    birth: `${formatDate(c.birthDate)} · ${ageAt(c.birthDate, DEMO_NOW)} ans`,
    phone: c.phone,
    job: c.job,
    wanted: wanted.has(c.id),
    dangerous: !!c.dangerous,
  }));

  return (
    <>
      <PageHeader title="Citoyens" description={`${rows.length} fiches. Cliquez sur un nom pour ouvrir son dossier.`} />
      <CitizenTable rows={rows} />
    </>
  );
}
