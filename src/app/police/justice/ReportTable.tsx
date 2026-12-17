import Link from "next/link";
import { CalendarDays, ExternalLink, Shield } from "lucide-react";
import { formatDate, formatMoney, fullName, getCharge, sentence, type ArrestReport, type Directory } from "@/lib/data";
import { Avatar, Badge, Empty, StatusBadge } from "@/components/ui";
import { photoSrc } from "@/lib/photo";
import { DojStatusSelect, JudgeModal, RequisitionModal, TakeCaseButton } from "./JusticeForms";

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
    <div className="card relative overflow-x-auto">
      <table className="w-full min-w-[860px]">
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
            const open = r.status === "Transmis DOJ";
            const charges = chargesText(r);
            return (
              <tr key={`${r.id}-${cid}`} className="align-middle">
                <td className="py-3.5 pr-4 pl-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={name} size={32} photo={c ? photoSrc("citizen", c.id, c.photo) : undefined} />
                    <div className="min-w-0">
                      {c ? (
                        <Link href={`/police/citizens/${c.id}`} className="block truncate text-[13.5px] font-semibold hover:text-accent-ink">{name}</Link>
                      ) : (
                        <span className="block text-[13.5px] font-semibold">{name}</span>
                      )}
                      <span className="tabular block text-[12px] text-text-3">{c?.birthDate ? formatDate(c.birthDate) : "—"}</span>
                    </div>
                  </div>
                </td>
                <td className="max-w-[230px] py-3.5 pr-4">
                  <span title={charges} className="line-clamp-2 text-[13px] font-medium">{charges || "—"}</span>
                </td>
                <td className="tabular py-3.5 pr-4 text-[13px] whitespace-nowrap">
                  <span className="block font-medium">{formatMoney(s.fine)}</span>
                  <span className="block text-text-2">{s.minutes} min</span>
                  {s.from && <span className="block text-[11.5px] text-text-3">{s.from}</span>}
                </td>
                <td className="py-3.5 pr-4">
                  {lawyer ? <Badge tone="ok" className="whitespace-nowrap">{fullName(lawyer)}</Badge> : <Badge>Non</Badge>}
                </td>
                <td className="py-3.5 pr-4 text-[13px]">
                  {author ? (
                    <div className="flex items-start gap-1.5">
                      <Shield aria-hidden className="mt-0.5 size-3.5 shrink-0 text-text-3" />
                      <div>
                        <span className="block">{author.matricule} | {fullName(author)}</span>
                        <span className="tabular mt-0.5 flex items-center gap-1.5 text-[12px] whitespace-nowrap text-text-3">
                          <CalendarDays aria-hidden className="size-3.5" />
                          {formatDate(r.createdAt)} · {author.service}
                        </span>
                      </div>
                    </div>
                  ) : "—"}
                </td>
                <td className="py-3.5 pr-4">
                  {mode === "procureur" && open ? (
                    <DojStatusSelect id={r.id} value={r.dojStatus ?? "En attente"} />
                  ) : r.dojStatus && r.dojStatus !== "Jugé" && open ? (
                    <Badge tone={r.dojStatus === "Attente de jugement" ? "warn" : "neutral"} className="whitespace-nowrap">{r.dojStatus}</Badge>
                  ) : r.dojStatus === "Classé sans suite" ? (
                    <Badge className="whitespace-nowrap">Classé sans suite</Badge>
                  ) : (
                    <StatusBadge status={r.status} />
                  )}
                </td>
                <td className="py-3.5 pr-5">
                  <div className="flex flex-col items-start gap-1.5">
                    {open && mode === "procureur" && (
                      <RequisitionModal id={r.id} fine={s.fine} minutes={s.minutes} note={r.requisition?.note} subtitle={`${r.number} · ${name}`} />
                    )}
                    {open && mode === "juge" && (
                      <JudgeModal id={r.id} fine={s.fine} minutes={s.minutes} note={r.requisition?.note} subtitle={`${r.number} · ${name}`} />
                    )}
                    {open && mode === "avocat" && !r.doj?.lawyer && <TakeCaseButton id={r.id} take />}
                    {open && mode === "avocat" && r.doj?.lawyer === me && <TakeCaseButton id={r.id} take={false} />}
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
