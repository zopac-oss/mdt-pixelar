import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate } from "@/components/Gate";
import Link from "next/link";
import { directory, formatDateTime, listReports, needsJudgement, qualification, sentence, formatMoney } from "@/lib/data";
import { canReview, requireMe } from "@/lib/me";
import { validateReport } from "../registry/arrest-reports/actions";
import { Badge, CategoryBadge, Empty, PageHeader, Panel, StatusBadge } from "@/components/ui";

export const metadata: Metadata = { title: "Vérification procédure" };

async function Verification() {
  const [me, reports, dir] = await Promise.all([requireMe(), listReports(), directory()]);
  const reviewer = canReview(me);
  const queue = reports.filter((r) => r.status === "Soumis");
  const recent = reports.filter((r) => r.status !== "Soumis" && r.status !== "Brouillon").slice(0, 8);
  return (
    <>
      <PageHeader title="Vérification procédure" description={reviewer ? "Relire, valider ou refuser les rapports. Un refus renvoie le rapport à son auteur avec le motif." : "Les rapports en attente. Seule la DOJ Division peut les valider ou les refuser."} />
      <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold">À vérifier <Badge tone="accent">{queue.length}</Badge></h2>
      {queue.length ? (
        <ul className="mb-8 space-y-4">
          {queue.map((r) => {
            const s = sentence(r);
            return (
              <li key={r.id} className="card p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-[12.5px] text-text-3">{r.number}</span>
                  <Link href={`/police/registry/arrest-reports/${r.id}`} className="min-w-[min(100%,14rem)] flex-1 text-[15px] font-semibold underline-offset-4 hover:underline">{r.title}</Link>
                  <CategoryBadge category={qualification(r)} />
                </div>
                <p className="mt-1.5 text-[13px] text-text-2">
                  {r.citizenIds.map((id) => dir.citizenName(id)).join(", ")} · {s.minutes} min · {formatMoney(s.fine)} · par {dir.agentName(r.authorId)} le {formatDateTime(r.createdAt)}
                </p>
                {needsJudgement(r) && <p className="mt-2 text-[13px] text-doj">À la validation, ce rapport part à la DOJ Division.</p>}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  <Link href={`/police/registry/arrest-reports/${r.id}`} className="btn btn-ghost">Lire le rapport</Link>
                  {reviewer && (
                    <span className="ml-auto flex flex-wrap justify-end gap-2">
                      <Link href={`/police/registry/arrest-reports/${r.id}`} className="btn btn-ghost text-danger">Refuser avec un motif</Link>
                      <form action={validateReport}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="btn btn-primary">{needsJudgement(r) ? "Valider et transmettre à la Justice" : "Valider"}</button>
                      </form>
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Panel className="mb-8"><Empty>Aucun rapport à vérifier.</Empty></Panel>
      )}
      <Panel title="Traités récemment">
        {!recent.length && <Empty>Aucun rapport traité pour l&apos;instant.</Empty>}
        <ul className="divide-y divide-line">
          {recent.map((r) => (
            <li key={r.id}>
              <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-[13.5px]">
                <span className="font-mono text-[12.5px] text-text-3">{r.number}</span>
                <span className="min-w-0 flex-1 truncate max-sm:order-last max-sm:basis-full">{r.title}</span>
                <StatusBadge status={r.status} />
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}

export default function VerificationPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="review">
        <Verification />
      </Gate>
    </Suspense>
  );
}
