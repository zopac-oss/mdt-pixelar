import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Check, X } from "lucide-react";
import {
  formatDateTime,
  formatMoney,
  fullName,
  getAgent,
  getCharge,
  getCitizen,
  getReport,
  needsJudgement,
  qualification,
  REPORT_STEPS,
  sentence,
  type ArrestReport,
} from "@/lib/data";
import { Avatar, Badge, CategoryBadge, Panel, StatusBadge } from "@/components/ui";
import Loading from "../../../loading";
import { cn } from "@/lib/cn";

export async function generateMetadata({ params }: PageProps<"/police/registry/arrest-reports/[id]">) {
  const r = getReport((await params).id);
  return { title: r ? r.number : "Rapport introuvable" };
}

export default function ReportPage({ params }: PageProps<"/police/registry/arrest-reports/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <ReportView params={params} />
    </Suspense>
  );
}

/** Frise des statuts (suggestion « parcours du rapport »). */
function Timeline({ report }: { report: ArrestReport }) {
  const doj = needsJudgement(report);
  const steps = REPORT_STEPS.filter((s) => doj || (s !== "Transmis DOJ" && s !== "Jugé"));
  const refused = report.status === "Refusé";
  // Un rapport refusé s'arrête à l'étape « Validé », marquée comme refusée.
  const reached = refused ? steps.indexOf("Validé") : steps.indexOf(report.status as (typeof steps)[number]);

  return (
    <ol aria-label="Parcours du rapport" className="flex items-start">
      {steps.map((s, i) => {
        const done = i < reached || (i === reached && s === "Clôturé");
        const current = i === reached && !done;
        const isRefusal = refused && i === reached;
        const label = isRefusal ? "Refusé" : s;
        return (
          <li key={s} className="flex flex-1 flex-col last:flex-none" aria-current={current ? "step" : undefined}>
            <div className="flex w-full items-center">
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border text-[12px] font-semibold",
                  isRefusal && "border-danger bg-danger text-white",
                  !isRefusal && done && "border-accent bg-accent text-white",
                  !isRefusal && current && "border-accent bg-accent-soft text-accent-ink ring-4 ring-accent-soft",
                  !isRefusal && !done && !current && "border-line-strong text-text-3",
                )}
              >
                {isRefusal ? <X aria-hidden className="size-3.5" /> : done ? <Check aria-hidden className="size-3.5" /> : i + 1}
              </span>
              {i < steps.length - 1 && (
                <span className={cn("h-px flex-1", i < reached ? "bg-accent" : "bg-line-strong")} />
              )}
            </div>
            <span
              className={cn(
                "mt-2 self-start text-[12.5px] whitespace-nowrap",
                isRefusal ? "font-medium text-danger" : current ? "font-medium text-text" : done ? "text-text-2" : "text-text-3",
              )}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

async function ReportView({ params }: Pick<PageProps<"/police/registry/arrest-reports/[id]">, "params">) {
  const { id } = await params;
  const r = getReport(id);
  if (!r) notFound();

  const s = sentence(r);
  const author = getAgent(r.authorId);
  const q = qualification(r);

  return (
    <>
      <Link href="/police/registry/arrest-reports" className="mb-3 inline-flex text-[13px] text-text-3 transition-colors hover:text-text-2">
        ← Rapports d&apos;arrestation
      </Link>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[12.5px] text-text-3">{r.number}</p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-[-0.015em] text-balance">{r.title}</h1>
          <p className="mt-1 text-[13.5px] text-text-2">
            Rédigé par {author ? `${author.matricule} | ${fullName(author)}` : "—"} le {formatDateTime(r.createdAt)}
          </p>
        </div>
        <StatusBadge status={r.status} />
      </header>

      <div className="mb-5 rounded-[var(--radius-lg)] border border-line bg-panel px-6 pt-5 pb-4">
        <Timeline report={r} />
        {r.refusalReason && (
          <p className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-[13.5px]">
            <span className="font-medium text-danger">Motif du refus : </span>
            {r.refusalReason}
          </p>
        )}
        {needsJudgement(r) && !r.refusalReason && (
          <p className="mt-4 text-[13px] text-text-2">
            <Badge tone="doj" className="mr-2">DOJ</Badge>
            Ce rapport contient un {q.toLowerCase()} : il est envoyé au DOJ à la validation.
          </p>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Chefs d'inculpation" action={<CategoryBadge category={q} />}>
          <table className="w-full text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-line text-[12.5px] text-text-3">
                <th scope="col" className="py-2.5 pl-5 font-medium">Chef</th>
                <th scope="col" className="py-2.5 font-medium">Catégorie</th>
                <th scope="col" className="py-2.5 text-right font-medium">Amende</th>
                <th scope="col" className="py-2.5 pr-5 text-right font-medium">Peine</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {r.charges.map((c) => {
                const ch = getCharge(c.code)!;
                return (
                  <tr key={c.code}>
                    <td className="py-3 pl-5">
                      {c.count > 1 && <span className="text-text-3">{c.count} × </span>}
                      {ch.label}
                    </td>
                    <td className="py-3"><CategoryBadge category={ch.category} /></td>
                    <td className="tabular py-3 text-right text-text-2">{formatMoney(ch.fine * c.count)}</td>
                    <td className="tabular py-3 pr-5 text-right text-text-2">{ch.minutes * c.count} min</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-line-strong font-semibold">
                <td className="py-3 pl-5" colSpan={2}>Total</td>
                <td className="tabular py-3 text-right">{formatMoney(s.fine)}</td>
                <td className="tabular py-3 pr-5 text-right">{s.minutes} min</td>
              </tr>
            </tfoot>
          </table>
        </Panel>

        <div className="space-y-5">
          <Panel title="Individus">
            <ul className="divide-y divide-line">
              {r.citizenIds.map((cid) => {
                const c = getCitizen(cid);
                if (!c) return null;
                return (
                  <li key={cid}>
                    <Link href={`/police/citizens/${cid}`} className="row-link flex items-center gap-3 px-5 py-3">
                      <Avatar name={fullName(c)} size={32} />
                      <span className="text-[13.5px] font-medium">{fullName(c)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Panel title="Agents présents">
            <ul className="divide-y divide-line">
              {r.agentIds.map((aid) => {
                const a = getAgent(aid);
                if (!a) return null;
                return (
                  <li key={aid} className="flex items-center justify-between px-5 py-3 text-[13.5px]">
                    <span>{a.matricule} | {fullName(a)}</span>
                    <span className="text-[12.5px] text-text-3">{a.grade} · {a.service}</span>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
