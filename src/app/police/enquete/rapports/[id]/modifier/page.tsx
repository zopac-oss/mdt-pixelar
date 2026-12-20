import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireMe } from "@/lib/me";
import { BackLink } from "@/components/ui";
import { MetroTitle } from "../../../MetroTitle";
import { metroAccess } from "../../../access";
import { platoon } from "../../../poles/platoons";
import { canReadReport, getMetroReport, reportRights } from "../../data";
import { reportOptions } from "../../options";
import { ReportForm } from "../../ReportForm";
import { reportType } from "../../types";

export const metadata: Metadata = { title: "Modifier le rapport" };

export default async function EditMetroReportPage({ params }: PageProps<"/police/enquete/rapports/[id]/modifier">) {
  const { id } = await params;
  const me = await requireMe();
  const [r, a] = await Promise.all([getMetroReport(id), metroAccess(me)]);
  const t = reportType(r?.type);
  if (!r || !t || !canReadReport(me, a, r)) notFound();
  const back = `/police/enquete/rapports/${r.id}`;
  if (!(await reportRights(me, a, r)).edit)
    return (
      <>
        <BackLink href={back}>Retour au rapport</BackLink>
        <p className="card p-6 text-[14px] text-text-2">Ce rapport est validé : seul l&apos;encadrement du pôle peut encore le modifier.</p>
      </>
    );
  return (
    <>
      <BackLink href={back}>Retour au rapport</BackLink>
      <MetroTitle title={`Modifier ${r.number}`} description={`${t.label} · ${platoon(r.pole)?.name}`} />
      <p className="mb-4 max-w-4xl rounded-[var(--radius)] border border-line bg-raised/40 px-4 py-3 text-[13px] leading-relaxed text-text-2"><span className="font-medium text-text">À quoi sert ce rapport : </span>{t.purpose}</p>
      <ReportForm type={t} pole={r.pole} options={await reportOptions(me, a)} report={r} />
    </>
  );
}
