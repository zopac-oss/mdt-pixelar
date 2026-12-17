import type { Metadata } from "next";
import { BackLink } from "@/components/ui";
import { notFound } from "next/navigation";
import { directory, fullName, getIncident, getReport, listReportPhotos, nowIso } from "@/lib/data";
import { Cover, coverClass, Sheet } from "@/components/print/Sheet";
import { ReportDoc, reportService } from "@/components/print/ReportDoc";
import { PrintViewer } from "@/components/print/PrintViewer";
import { discordDoc } from "@/lib/webhooks";

export async function generateMetadata({ params }: PageProps<"/police/registry/arrest-reports/[id]/imprimer">): Promise<Metadata> {
  const { id } = await params;
  const [r, dir] = await Promise.all([getReport(id), directory()]);
  return { title: { absolute: r ? reportFileName(r, dir) : "Rapport d'arrestation" } };
}

/** « Rapport d'arrestation - Prénom Nom » : nom du PDF enregistré. */
function reportFileName(r: NonNullable<Awaited<ReturnType<typeof getReport>>>, dir: Awaited<ReturnType<typeof directory>>) {
  const names = r.citizenIds.map((cid) => dir.citizen(cid)).filter((c) => !!c).map((c) => fullName(c));
  return `Rapport d'arrestation - ${names.length ? names.join(", ") : r.number}`;
}

export default async function PrintReportPage({ params }: PageProps<"/police/registry/arrest-reports/[id]/imprimer">) {
  const { id } = await params;
  const [r, dir, now, photos] = await Promise.all([getReport(id), directory(), nowIso(), listReportPhotos(id)]);
  if (!r) notFound();
  const incident = r.incidentId ? await getIncident(r.incidentId) : null;
  const service = reportService(r, dir);
  const people = r.citizenIds.map((cid) => dir.citizen(cid)).filter((c) => !!c);
  const subject = people.length ? people.map((c) => fullName(c)).join(", ") : "individu non identifié";

  return (
    <>
      <BackLink href={`/police/registry/arrest-reports/${r.id}`} className="no-print">{r.number}</BackLink>
      <PrintViewer discord={await discordDoc({ hook: "arrest-report", title: `${r.number} · ${r.title}`, subject, reference: r.number, path: `/police/registry/arrest-reports/${r.id}` })} fileName={reportFileName(r, dir)} title="Imprimer le rapport" pages={["la page de garde", "le rapport"]} description="Une page de garde, puis le rapport officiel avec ses photos. À l'impression, il se répartit sur autant de pages A4 que nécessaire.">
        <Sheet label="la page de garde" className={coverClass}>
          <Cover service={service} number={r.number} kind="Rapport d'arrestation" subject={`Rapport d'arrestation de ${subject}`} form={`${service}-RA`} />
        </Sheet>
        <ReportDoc r={r} dir={dir} incident={incident} now={now} photos={photos} />
      </PrintViewer>
    </>
  );
}
