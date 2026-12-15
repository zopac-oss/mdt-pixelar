import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { CitizenForm } from "../CitizenForm";
import { LICENSES } from "../licenses";

export const metadata: Metadata = { title: "Recenser un citoyen" };

export default function NewCitizenPage() {
  return (
    <>
      <Link href="/police/citizens" className="mb-3 inline-flex text-[13px] text-text-3 transition-colors hover:text-text-2">
        ← Citoyens
      </Link>
      <PageHeader title="Recenser un citoyen" description="Remplissez au moins le nom, le prénom, la date de naissance et le sexe." />
      <CitizenForm licenses={LICENSES} />
    </>
  );
}
