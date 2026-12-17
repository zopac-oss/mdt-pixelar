import type { Metadata } from "next";
import { BackLink } from "@/components/ui";
import { notFound } from "next/navigation";
import { fullName, getCitizen, isOnRecord, listReports, listSimple, listWarrants, nowIso } from "@/lib/data";
import { getMe } from "@/lib/me";
import { RecordDoc } from "@/components/print/RecordDoc";
import { PrintViewer } from "@/components/print/PrintViewer";
import { discordDoc } from "@/lib/webhooks";

export async function generateMetadata({ params }: PageProps<"/police/citizens/[id]/casier">): Promise<Metadata> {
  const c = await getCitizen((await params).id);
  return { title: { absolute: c ? `Extrait casier judiciaire - ${fullName(c)}` : "Extrait casier judiciaire" } };
}

export default async function PrintRecordPage({ params }: PageProps<"/police/citizens/[id]/casier">) {
  const { id } = await params;
  const [c, reports, warrants, prison, tickets, now, me] = await Promise.all([
    getCitizen(id), listReports(), listWarrants(), listSimple("prison"), listSimple("ticket"), nowIso(), getMe(),
  ]);
  if (!c) notFound();
  return (
    <>
      <BackLink href={`/police/citizens/${c.id}`} className="no-print">{fullName(c)}</BackLink>
      <PrintViewer discord={await discordDoc({ hook: "record", title: `Extrait de casier judiciaire · ${fullName(c)}`, subject: fullName(c), reference: `CJ-${c.id.slice(0, 8).toUpperCase()}`, path: `/police/citizens/${c.id}` })} fileName={`Extrait casier judiciaire - ${fullName(c)}`} title="Imprimer le casier judiciaire" pages={["le casier"]} description="Extrait du casier : identité, mandats actifs, condamnations, prison fédérale et tickets.">
        <RecordDoc
          c={c}
          record={reports.filter((r) => r.citizenIds.includes(c.id) && isOnRecord(r)).reverse()}
          warrants={warrants.filter((w) => w.citizenId === c.id && w.status === "Actif")}
          prison={prison.filter((p) => p.citizen === c.id).reverse()}
          tickets={tickets.filter((t) => t.citizen === c.id).reverse()}
          now={now}
          me={me}
          reference={`CJ-${c.id.slice(0, 8).toUpperCase()}`}
        />
      </PrintViewer>
    </>
  );
}
