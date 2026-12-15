import type { Metadata } from "next";
import Link from "next/link";
import { formatDateTime, fullName, getAgent, getCitizen, listReports, needsJudgement, qualification, sentence, formatMoney } from "@/lib/data";
import { Badge, CategoryBadge, Empty, PageHeader, Panel } from "@/components/ui";
import { NoticeButton } from "@/components/NoticeButton";

export const metadata: Metadata = { title: "Vérification procédure" };

export default function VerificationPage() {
  const queue = listReports().filter((r) => r.status === "Soumis");
  const recent = listReports().filter((r) => r.status === "Validé" || r.status === "Refusé" || r.status === "Transmis DOJ").slice(0, 5);
  return (
    <>
      <PageHeader title="Vérification procédure" description="Relire, valider ou refuser les rapports. Un refus renvoie le rapport à son auteur avec le motif." />
      <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold">À vérifier <Badge tone="accent">{queue.length}</Badge></h2>
      {queue.length ? (
        <ul className="mb-8 space-y-4">
          {queue.map((r) => {
            const author = getAgent(r.authorId);
            const s = sentence(r);
            return (
              <li key={r.id} className="rounded-[var(--radius-lg)] border border-line bg-panel p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-[12.5px] text-text-3">{r.number}</span>
                  <Link href={`/police/registry/arrest-reports/${r.id}`} className="min-w-0 flex-1 text-[15px] font-semibold underline-offset-4 hover:underline">{r.title}</Link>
                  <CategoryBadge category={qualification(r)} />
                </div>
                <p className="mt-1.5 text-[13px] text-text-2">
                  {r.citizenIds.map((id) => getCitizen(id)).filter(Boolean).map((c) => fullName(c!)).join(", ")} · {s.minutes} min · {formatMoney(s.fine)} · par {author ? fullName(author) : "—"} le {formatDateTime(r.createdAt)}
                </p>
                {needsJudgement(r) && <p className="mt-2 text-[13px] text-doj">À la validation, ce rapport part au DOJ.</p>}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  <Link href={`/police/registry/arrest-reports/${r.id}`} className="btn btn-ghost">Lire le rapport</Link>
                  <span className="ml-auto flex gap-2">
                    <NoticeButton variant="danger">Refuser avec un motif</NoticeButton>
                    <NoticeButton variant="primary">Valider</NoticeButton>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Panel className="mb-8"><Empty>Aucun rapport à vérifier.</Empty></Panel>
      )}
      <Panel title="Traités récemment">
        <ul className="divide-y divide-line">
          {recent.map((r) => (
            <li key={r.id}>
              <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link flex items-center gap-3 px-5 py-3 text-[13.5px]">
                <span className="font-mono text-[12.5px] text-text-3">{r.number}</span>
                <span className="min-w-0 flex-1 truncate">{r.title}</span>
                <Badge tone={r.status === "Refusé" ? "danger" : r.status === "Transmis DOJ" ? "doj" : "ok"}>{r.status}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
