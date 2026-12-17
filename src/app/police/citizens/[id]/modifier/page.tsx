import { canFlagCitizen, getMe } from "@/lib/me";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fullName, getCitizen, listSimple } from "@/lib/data";
import { PageHeader, BackLink } from "@/components/ui";
import { CitizenForm } from "../../CitizenForm";
import { LICENSES } from "../../licenses";

export const metadata: Metadata = { title: "Modifier un citoyen" };

export default async function EditCitizenPage({ params }: PageProps<"/police/citizens/[id]/modifier">) {
  const { id } = await params;
  const c = await getCitizen(id);
  if (!c) notFound();
  return (
    <>
      <BackLink href={`/police/citizens/${c.id}`}>{fullName(c)}</BackLink>
      <PageHeader title={`Modifier ${fullName(c)}`} />
      <CitizenForm canFlag={canFlagCitizen(await getMe())} citizen={c} licenses={LICENSES} companies={(await listSimple("company")).map((c) => c.name ?? "").filter(Boolean)} />
    </>
  );
}
