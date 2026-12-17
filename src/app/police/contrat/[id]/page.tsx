import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/ui";
import { PrintViewer } from "@/components/print/PrintViewer";
import { discordDoc } from "@/lib/webhooks";
import { isHighRank, requireMe } from "@/lib/me";
import { get } from "@/lib/store";
import type { Contract } from "@/lib/contract";
import { ContractDoc } from "../ContractDoc";

export const metadata: Metadata = { title: "Contrat de travail" };

/** Un contrat signé : son agent ou le commandement peuvent le relire et l'imprimer. */
export default async function SignedContractPage({ params }: PageProps<"/police/contrat/[id]">) {
  const { id } = await params;
  const me = await requireMe();
  if (id !== me.username && !isHighRank(me)) notFound();
  const c = await get<Contract>("contract", id);
  if (!c) notFound();
  return (
    <>
      <BackLink href={id === me.username ? "/police/profil" : "/police/gestion/contrats"} className="no-print">
        {id === me.username ? "Mon profil" : "Contrats de travail"}
      </BackLink>
      <PrintViewer discord={await discordDoc({ hook: "contract", title: `Contrat de travail · ${c.agent.name}`, subject: `${c.agent.matricule} | ${c.agent.name}`, reference: `CT-${c.agent.matricule}`, path: `/police/contrat/${c.id}` })} fileName={`Contrat de travail - ${c.agent.name}`} title="Contrat de travail" pages={["le contrat"]} description={`Signé par ${c.agent.name} et ${c.captain.name}.`}>
        <ContractDoc agent={c.agent} captain={c.captain} service={c.service} date={c.signedAt} reference={`CT-${c.agent.matricule}`} agentSigned />
      </PrintViewer>
    </>
  );
}
