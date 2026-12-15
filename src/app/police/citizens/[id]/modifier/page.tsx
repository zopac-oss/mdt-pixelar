import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fullName, getCitizen, listSimple } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { CitizenForm } from "../../CitizenForm";
import { LICENSES } from "../../licenses";

export const metadata: Metadata = { title: "Modifier un citoyen" };

export default async function EditCitizenPage({ params }: PageProps<"/police/citizens/[id]/modifier">) {
  const { id } = await params;
  const c = await getCitizen(id);
  if (!c) notFound();
  return (
    <>
      <Link href={`/police/citizens/${c.id}`} className="mb-3 inline-flex text-[13px] text-text-3 transition-colors hover:text-text-2">
        ← {fullName(c)}
      </Link>
      <PageHeader title={`Modifier ${fullName(c)}`} />
      <CitizenForm citizen={c} licenses={LICENSES} companies={(await listSimple("company")).map((c) => c.name ?? "").filter(Boolean)} />
    </>
  );
}
