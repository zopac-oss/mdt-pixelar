import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate } from "@/components/Gate";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { listAccounts } from "@/lib/accounts";
import { formatDateTime } from "@/lib/data";
import { list } from "@/lib/store";
import type { Contract } from "@/lib/contract";

export const metadata: Metadata = { title: "Contrats de travail" };

async function Contracts() {
  const [contracts, accounts] = await Promise.all([list<Contract>("contract"), listAccounts()]);
  const signed = new Map(contracts.map((c) => [c.id, c]));
  const waiting = accounts.filter((a) => !signed.has(a.username) && a.grade !== "Captain");
  return (
    <>
      <PageHeader title="Contrats de travail" description="Chaque agent signe son contrat à sa première connexion ; le Captain le signe en tant qu'employeur." actions={<Badge tone="ok">{contracts.length} signé{contracts.length > 1 ? "s" : ""}</Badge>} />
      {waiting.length > 0 && (
        <div className="card mb-5 px-5 py-4">
          <p className="text-[13.5px] font-medium">Pas encore signé ({waiting.length})</p>
          <p className="mt-1 text-[13px] text-text-2">{waiting.map((a) => `${a.matricule} | ${a.firstName} ${a.lastName}`).join(" · ")}</p>
        </div>
      )}
      <DataTable
        searchPlaceholder="Agent, matricule ou grade"
        columns={[{ label: "Agent" }, { label: "Grade à la signature" }, { label: "Signé par" }, { label: "Signé le", align: "right" }]}
        rows={contracts
          .sort((a, b) => b.signedAt.localeCompare(a.signedAt))
          .map((c) => ({
            id: c.id,
            href: `/police/contrat/${c.id}`,
            date: c.signedAt,
            agent: c.agent.name,
            search: `${c.agent.name} ${c.agent.matricule} ${c.agent.grade}`,
            cells: [
              <span key="a" className="font-medium">{c.agent.matricule} | {c.agent.name}</span>,
              c.agent.grade,
              c.captain.name,
              <span key="d" className="tabular">{formatDateTime(c.signedAt)}</span>,
            ],
          }))}
        empty="Aucun contrat signé pour l'instant."
      />
    </>
  );
}

export default function ContractsPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">
        <Contracts />
      </Gate>
    </Suspense>
  );
}
