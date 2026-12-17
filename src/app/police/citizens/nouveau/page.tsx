import { canFlagCitizen, getMe } from "@/lib/me";
import { listSimple } from "@/lib/data";
import type { Metadata } from "next";
import { PageHeader, BackLink } from "@/components/ui";
import { CitizenForm } from "../CitizenForm";
import { LICENSES } from "../licenses";

export const metadata: Metadata = { title: "Recenser un citoyen" };

export default async function NewCitizenPage() {
  return (
    <>
      <BackLink href="/police/citizens">Citoyens</BackLink>
      <PageHeader title="Recenser un citoyen" description="Collez la photo avec Ctrl+V, puis remplissez la fiche." />
      <CitizenForm canFlag={canFlagCitizen(await getMe())} licenses={LICENSES} companies={(await listSimple("company")).map((c) => c.name ?? "").filter(Boolean)} />
    </>
  );
}
