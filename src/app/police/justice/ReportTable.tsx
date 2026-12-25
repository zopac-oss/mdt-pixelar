import Link from "next/link";
import { CalendarDays, ExternalLink, Shield } from "lucide-react";
import { formatDate, formatMoney, fullName, getCharge, sentence, type ArrestReport, type Directory } from "@/lib/data";
import { Avatar, Badge, Empty, StatusBadge } from "@/components/ui";
import { photoSrc } from "@/lib/photo";
import { CiModal, JudgeModal } from "./JusticeForms";

export type JusticeMode = "procureur" | "juge" | "avocat";

/** Peine affichée au DOJ : jugement, sinon peine demandée, sinon calcul des chefs. */
export function dojSentence(r: ArrestReport) {
  if (r.judgement) return { fine: r.judgement.fine, minutes: r.judgement.minutes, from: "Jugée" };
  if (r.requisition) return { fine: r.requisition.fine, minutes: r.requisition.minutes, from: "Demandée" };
  return { ...sentence(r), from: "" };
}

export const chargesText = (r: ArrestReport) =>
  r.charges.map((c) => `${getCharge(c.code)?.label ?? c.code}${c.count > 1 ? ` (x${c.count})` : ""}`).join(", ");

const th = "py-3 pr-4 text-left text-[11.5px] font-semibold uppercase tracking-wide text-text-3 whitespace-nowrap";

/** Tableau des rapports pour le DOJ : un individu par ligne. */
export function ReportTable({ reports, dir, mode, me, empty }: { reports: ArrestReport[]; dir: Directory; mode: JusticeMode; me: string; empty: string }) {
  const rows = reports.flatMap((r) => (r.citizenIds.length ? r.citizenIds : [""]).map((cid) => ({ r, cid })));
  if (!rows.length) return <div className="card"><Empty>{empty}</Empty></div>;
  return (
    <div className="card relative @container/stack">
      <table className="@max-[900px]/stack:stacked w-full">
        <thead className="border-b border-line">
          <tr>
            <th scope="col" className={`${th} pl-5`}>Individu</th>
            <th scope="col" className={th}>Chefs d&apos;inculpation</th>
            <th scope="col" className={th}>Peine</th>
            <th scope="col" className={th}>Avocat</th>
            <th scope="col" className={th}>Officier</th>
            <th scope="col" className={th}>Statut</th>
            <th scope="col" className={`${th} pr-5`}><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map(({ r, cid }) => {
            const c = dir.citizen(cid);
            const name = c ? fullName(c) : "Inconnu";
            const s = dojSentence(r);
            const author = dir.agent(r.authorId);
            const lawyer = dir.agent(r.doj?.lawyer);
            const open = r.status === "Transmis DOJ Division";
            const charges = chargesText(r);
            return (
              <tr key={`${r.id}-${cid}`} className="align-middle">
                <td className="py-3.5 pr-4 pl-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={name} size={32} photo={c ? photoSrc("citizen", c.id, c.photo) : undefined} />
                    <div className="min-w-0">
                      {c ? (
                        <Link href={`/police/citizens/${c.id}`} className="block text-[13.5px] font-semibold hover:text-accent-ink">{name}</Link>
                      ) : (
                        <span className="block text-[13.5px] font-semibold">{name}</span>
                      )}
                      <span className="tabular block text-[12px] text-text-3">{c?.birthDate ? formatDate(c.birthDate) : "—"}</span>
                    </div>
                  </div>
                </td>
                <td data-label="Chefs" className="max-w-[230px] py-3.5 pr-4">
                  <span title={charges} className="line-clamp-2 text-[13px] font-medium">{charges || "—"}</span>
                </td>
                <td data-label="Peine" className="tabular py-3.5 pr-4 text-[13px] whitespace-nowrap">
                  <span className="block font-medium">{formatMoney(s.fine)}</span>
                  <span className="block text-text-2">{s.minutes} min</span>
                  {s.from && <span className="block text-[11.5px] text-text-3">{s.from}</span>}
                </td>
                <td data-label="Avocat" className="py-3.5 pr-4">
                  {lawyer ? <Badge tone="ok" className="h-auto min-h-6 shrink whitespace-normal">{fullName(lawyer)}</Badge> : <Badge>Non</Badge>}
                </td>
                <td data-label="Officier" className="py-3.5 pr-4 text-[13px]">
                  {author ? (
                    <div className="flex items-start gap-1.5">
                      <Shield aria-hidden className="mt-0.5 size-3.5 shrink-0 text-text-3 @max-[900px]/stack:hidden" />
                      <div>
                        <span className="block">{author.matricule} | {fullName(author)}</span>
                        <span className="tabular mt-0.5 flex items-center gap-1.5 text-[12px] text-text-3 @max-[900px]/stack:justify-end">
                          <CalendarDays aria-hidden className="size-3.5" />
                          {formatDate(r.createdAt)} · {author.service}
                        </span>
                      </div>
                    </div>
                  ) : "—"}
                </td>
                <td data-label="Statut" className="py-3.5 pr-4">
                  {r.ci && open ? (
                    <Badge tone="warn" className="whitespace-nowrap">CI faite · à juger</Badge>
                  ) : r.dojStatus && r.dojStatus !== "Jugé" && open ? (
                    <Badge tone={r.dojStatus === "Attente de jugement" ? "warn" : "neutral"} className="whitespace-nowrap">{r.dojStatus}</Badge>
                  ) : r.dojStatus === "Classé sans suite" ? (
                    <Badge className="whitespace-nowrap">Classé sans suite</Badge>
                  ) : (
                    <StatusBadge status={r.status} />
                  )}
                </td>
                <td className="py-3.5 pr-5">
                  <div className="flex flex-col items-start gap-1.5 @max-[900px]/stack:flex-row @max-[900px]/stack:flex-wrap">
                    {open && mode === "procureur" && r.doj?.prosecutor === me && !r.ci && (
                      <CiModal id={r.id} fine={s.fine} minutes={s.minutes} subtitle={`${r.number} · ${name}`} />
                    )}
                    {open && mode === "juge" && r.doj?.judge === me && (
                      <JudgeModal id={r.id} fine={s.fine} minutes={s.minutes} note={r.requisition?.note} subtitle={`${r.number} · ${name}`} charges={r.charges.map((c) => (c.count > 1 ? `${c.code} x${c.count}` : c.code)).join("\n")} />
                    )}
                    <Link
                      href={`/police/registry/arrest-reports/${r.id}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium text-text-2 transition-colors duration-150 hover:bg-hover hover:text-text"
                    >
                      <ExternalLink aria-hidden className="size-3.5" />
                      Consulter
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
