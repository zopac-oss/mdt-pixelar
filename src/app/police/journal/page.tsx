import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { listAudit } from "@/lib/audit";
import { formatDateTime } from "@/lib/data";
import { Gate } from "@/components/Gate";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { ActionForm } from "@/components/ActionForm";
import { restoreEntry } from "./actions";

export const metadata: Metadata = { title: "Journal des actions" };

async function Journal() {
  const rows = await listAudit();
  const kinds = [...new Set(rows.map((r) => r.action))].sort((a, b) => a.localeCompare(b, "fr"));
  return (
    <>
      <PageHeader
        title="Journal des actions"
        description="Suppressions, comptes, grades et identifiants : qui a fait quoi, et quand. Une fiche ou un compte supprimé peut être restauré tel qu'il était."
      />
      <DataTable
        searchPlaceholder="Action, fiche ou agent"
        filters={kinds}
        columns={[{ label: "Date" }, { label: "Action" }, { label: "Concerne" }, { label: "Par" }, { label: "", align: "right" }]}
        rows={rows.map((r) => ({
          id: r.id,
          date: r.at,
          agent: r.byName,
          filter: r.action,
          search: `${r.action} ${r.target} ${r.byName}`,
          cells: [
            <span key="d" className="ident text-[12.5px] text-text-2">{formatDateTime(r.at)}</span>,
            <span key="a" className="font-medium">{r.action}</span>,
            <span key="t" className="line-clamp-2 max-w-[420px] text-[13px] text-text-2">
              {r.href && !r.data ? <Link href={r.href} className="hover:text-text hover:underline">{r.target}</Link> : r.target}
            </span>,
            <span key="b" className="text-[12.5px] text-text-3">{r.byName}</span>,
            r.restoredAt ? (
              <span key="r" className="text-[12px] text-ok">Restauré · {r.restoredBy}</span>
            ) : r.data || r.account ? (
              <ActionForm key="r" action={restoreEntry.bind(null, r.id)} submit="Restaurer" className="flex flex-col items-end [&_button]:h-8 [&_button]:px-3 [&_button]:text-[12.5px] [&>div]:mt-0">
                <span />
              </ActionForm>
            ) : (
              <span key="r" />
            ),
          ],
        }))}
        empty="Aucune action notée pour l'instant."
      />
    </>
  );
}

export default function JournalPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">
        <Journal />
      </Gate>
    </Suspense>
  );
}
