import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import {
  formatDateTime,
  formatMoney,
  directory,
  fullName,
  listReports,
  qualification,
  sentence,
  type ArrestReport,
} from "@/lib/data";
import { CategoryBadge, Empty, PageHeader, StatusBadge } from "@/components/ui";
import Loading from "../../loading";
import { cn } from "@/lib/cn";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Rapports d'arrestation" };

const FILTERS: { id: string; label: string; test: (r: ArrestReport) => boolean }[] = [
  { id: "tous", label: "Tous", test: () => true },
  { id: "a-verifier", label: "À vérifier", test: (r) => r.status === "Soumis" },
  { id: "doj", label: "Transmis DOJ", test: (r) => r.status === "Transmis DOJ" },
  { id: "refuses", label: "Refusés", test: (r) => r.status === "Refusé" },
  { id: "termines", label: "Jugés et clôturés", test: (r) => r.status === "Jugé" || r.status === "Clôturé" },
  { id: "brouillons", label: "Brouillons", test: (r) => r.status === "Brouillon" },
];

export default function ReportsPage({ searchParams }: PageProps<"/police/registry/arrest-reports">) {
  return (
    <>
      <PageHeader
        title="Rapports d'arrestation"
        description="Du brouillon au jugement. Un délit majeur ou un crime part au DOJ à la validation."
        actions={
          <Link href="/police/registry/arrest-reports/nouveau" className="btn btn-primary">
            Nouveau rapport
          </Link>
        }
      />
      <Suspense fallback={<Loading />}>
        <ReportList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ReportList({ searchParams }: Pick<PageProps<"/police/registry/arrest-reports">, "searchParams">) {
  const sp = await searchParams;
  const [reports, dir, me] = await Promise.all([listReports(), directory(), getSession()]);
  // Les brouillons ne sont visibles que par leur auteur.
  const all = reports.filter((r) => r.status !== "Brouillon" || r.authorId === me?.username);
  const current = FILTERS.find((f) => f.id === sp.statut) ?? FILTERS[0];
  const rows = all.filter(current.test);

  return (
    <div className="rounded-[var(--radius-lg)] border border-line bg-panel">
      <nav aria-label="Filtrer par statut" className="flex flex-wrap gap-1 border-b border-line px-3 py-2.5">
        {FILTERS.map((f) => {
          const n = all.filter(f.test).length;
          const on = f.id === current.id;
          return (
            <Link
              key={f.id}
              href={f.id === "tous" ? "/police/registry/arrest-reports" : `/police/registry/arrest-reports?statut=${f.id}`}
              replace
              scroll={false}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex h-8 items-center gap-2 rounded-md px-3 text-[13px] transition-colors duration-150",
                on ? "bg-raised font-medium text-text" : "text-text-2 hover:bg-hover hover:text-text",
              )}
            >
              {f.label}
              <span className="tabular text-[12px] text-text-3">{n}</span>
            </Link>
          );
        })}
      </nav>

      {rows.length ? (
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line text-[12.5px] text-text-3">
              <th scope="col" className="py-2.5 pl-5 font-medium">Rapport</th>
              <th scope="col" className="py-2.5 font-medium">Individus</th>
              <th scope="col" className="py-2.5 font-medium">Qualification</th>
              <th scope="col" className="py-2.5 text-right font-medium">Peine</th>
              <th scope="col" className="py-2.5 pl-6 font-medium">Auteur</th>
              <th scope="col" className="py-2.5 pr-5 text-right font-medium">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => {
              const s = sentence(r);
              const author = dir.agent(r.authorId);
              const people = r.citizenIds.map((id) => dir.citizen(id)).filter(Boolean);
              return (
                <tr key={r.id} className="row-link relative align-top">
                  <td className="max-w-[340px] py-3 pl-5">
                    <Link href={`/police/registry/arrest-reports/${r.id}`} className="block after:absolute after:inset-0">
                      <span className="block truncate font-medium">{r.title}</span>
                      <span className="block text-[12.5px] text-text-3">
                        <span className="font-mono">{r.number}</span> · {formatDateTime(r.createdAt)}
                      </span>
                    </Link>
                  </td>
                  <td className="py-3 text-[13.5px] text-text-2">
                    {people.map((p) => (
                      <span key={p!.id} className="block">{fullName(p!)}</span>
                    ))}
                  </td>
                  <td className="py-3"><CategoryBadge category={qualification(r)} /></td>
                  <td className="tabular py-3 text-right text-[13.5px]">
                    <span className="block">{s.minutes} min</span>
                    <span className="block text-[12.5px] text-text-3">{formatMoney(s.fine)}</span>
                  </td>
                  <td className="py-3 pl-6 text-[13.5px] text-text-2">{author ? fullName(author) : "—"}</td>
                  <td className="py-3 pr-5 text-right"><StatusBadge status={r.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <Empty>{all.length ? `Aucun rapport dans « ${current.label} ».` : "Aucun rapport pour l'instant. Cliquez sur « Nouveau rapport » pour rédiger le premier."}</Empty>
      )}
    </div>
  );
}
