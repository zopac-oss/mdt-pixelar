import type { Metadata } from "next";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { activeWarrants, ageAt, formatDate, listCitizens, nowIso } from "@/lib/data";
import { photoSrc } from "@/lib/photo";
import { PageHeader } from "@/components/ui";
import { CitizenTable } from "./CitizenTable";

export const metadata: Metadata = { title: "Citoyens" };

export default async function CitizensPage() {
  const [citizens, warrants, now] = await Promise.all([listCitizens(), activeWarrants(), nowIso()]);
  const wanted = new Set(warrants.map((w) => w.citizenId));
  const rows = citizens.map((c) => ({
    id: c.id,
    name: `${c.lastName} ${c.firstName}`,
    photo: photoSrc("citizen", c.id, c.photo),
    search: `${c.firstName} ${c.lastName} ${c.phone ?? ""} ${c.job ?? ""} ${c.affiliation ?? ""} ${c.fingerprintId ?? ""}`,
    birth: `${formatDate(c.birthDate)} · ${ageAt(c.birthDate, now)} ans`,
    phone: c.phone,
    job: c.job,
    affiliation: c.affiliation,
    wanted: wanted.has(c.id),
    deceased: !!c.deceased,
    mostWanted: !!c.mostWanted,
  }));

  return (
    <>
      <PageHeader
        title="Citoyens"
        description={rows.length ? `${rows.length} fiche${rows.length > 1 ? "s" : ""}. Cliquez sur un nom pour ouvrir son dossier.` : "Aucun citoyen recensé pour l'instant."}
        actions={
          <Link href="/police/citizens/nouveau" className="btn btn-primary">
            <UserPlus aria-hidden className="size-4" />
            Recenser un citoyen
          </Link>
        }
      />
      <CitizenTable rows={rows} />
    </>
  );
}
