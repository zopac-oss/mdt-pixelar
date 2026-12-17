import type { Metadata } from "next";
import { BackLink } from "@/components/ui";
import { notFound } from "next/navigation";
import { directory, fullName, getCitizen, isOnRecord, listIncidents, listReports, listReportPhotos, listSimple, listWarrants, nowIso } from "@/lib/data";
import { getMe } from "@/lib/me";
import { Cover, coverClass, Sheet } from "@/components/print/Sheet";
import { RecordDoc } from "@/components/print/RecordDoc";
import { ReportDoc } from "@/components/print/ReportDoc";
import { PrintViewer } from "@/components/print/PrintViewer";
import { discordDoc } from "@/lib/webhooks";

export async function generateMetadata({ params }: PageProps<"/police/citizens/[id]/dossier">): Promise<Metadata> {
  const c = await getCitizen((await params).id);
  return { title: { absolute: c ? `Dossier d'arrestation - ${fullName(c)}` : "Dossier d'arrestation" } };
}

/** Le dossier remis au DOJ : page de garde, casier, puis chaque rapport d'arrestation du citoyen. */
export default async function ArrestFilePage({ params }: PageProps<"/police/citizens/[id]/dossier">) {
  const { id } = await params;
  const [c, reports, warrants, prison, tickets, incidents, dir, now, me] = await Promise.all([
    getCitizen(id), listReports(), listWarrants(), listSimple("prison"), listSimple("ticket"), listIncidents(), directory(), nowIso(), getMe(),
  ]);
  if (!c) notFound();
  const mine = reports.filter((r) => r.citizenIds.includes(c.id));
  const sent = mine.filter((r) => r.status !== "Brouillon");
  const service = me?.service ?? "LSPD";
  const ref = `DA-${c.id.slice(0, 8).toUpperCase()}`;
  const photos = await Promise.all(sent.map((r) => listReportPhotos(r.id)));
  const pages = ["la page de garde", "le casier", ...sent.map((r) => `le ${r.number}`)];

  return (
    <>
      <BackLink href={`/police/citizens/${c.id}`} className="no-print">{fullName(c)}</BackLink>
      <PrintViewer
        discord={await discordDoc({ hook: "record", title: `Dossier d'arrestation · ${fullName(c)}`, subject: fullName(c), reference: ref, path: `/police/citizens/${c.id}` })}
        fileName={`Dossier d'arrestation - ${fullName(c)}`}
        title="Dossier d'arrestation"
        pages={pages}
        description={`Page de garde, extrait de casier puis ${sent.length > 1 ? `les ${sent.length} rapports d'arrestation` : sent.length ? "le rapport d'arrestation" : "aucun rapport (les brouillons ne sont pas repris)"} de ${fullName(c)}.`}
      >
        <Sheet label="la page de garde" className={coverClass}>
          <Cover service={service} number={ref} kind="Dossier d'arrestation" subject={`Dossier de ${fullName(c)}`} form={`${service}-DA`} />
        </Sheet>
        <RecordDoc
          c={c}
          record={mine.filter(isOnRecord).reverse()}
          warrants={warrants.filter((w) => w.citizenId === c.id && w.status === "Actif")}
          prison={prison.filter((p) => p.citizen === c.id).reverse()}
          tickets={tickets.filter((t) => t.citizen === c.id).reverse()}
          now={now}
          me={me}
          reference={ref}
        />
        {sent.map((r, i) => (
          <ReportDoc key={r.id} r={r} photos={photos[i]} dir={dir} incident={incidents.find((i) => i.id === r.incidentId) ?? null} now={now} label={`le ${r.number}`} />
        ))}
      </PrintViewer>
    </>
  );
}
