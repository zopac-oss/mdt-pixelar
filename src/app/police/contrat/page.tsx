import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { PrintViewer } from "@/components/print/PrintViewer";
import { requireMe } from "@/lib/me";
import { get } from "@/lib/store";
import { employer, type Contract } from "@/lib/contract";
import { ContractDoc } from "./ContractDoc";
import { SignForm } from "./SignForm";

export const metadata: Metadata = { title: "Contrat de travail" };

async function ToSign() {
  const me = await requireMe();
  const signed = await get<Contract>("contract", me.username);
  if (signed) redirect(`/police/contrat/${me.username}`);
  const captain = await employer();
  const today = new Date().toISOString();
  const agent = { username: me.username, name: `${me.firstName} ${me.lastName}`, matricule: me.matricule, grade: me.grade, font: me.signatureFont };
  return (
    <>
      <PageHeader title="Contrat de travail" description="Bienvenue au LSPD. Avant d'ouvrir le MDT, lisez et signez votre contrat : le Captain l'a déjà signé." />
      <div className="mb-5">
        <SignForm name={agent.name} />
      </div>
      <PrintViewer fileName={`Contrat de travail - ${agent.name}`} title="Votre contrat" pages={["le contrat"]} description="Signé par le Captain. Votre signature s'ajoute quand vous signez.">
        <ContractDoc agent={agent} captain={captain} service={me.service ?? "LSPD"} date={today} reference={`CT-${agent.matricule}`} agentSigned={false} />
      </PrintViewer>
    </>
  );
}

/** Première connexion : le contrat à signer avant d'utiliser le MDT. */
export default function ContractPage() {
  return (
    <Suspense fallback={<PageHeader title="Contrat de travail" />}>
      <ToSign />
    </Suspense>
  );
}
