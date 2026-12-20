import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { listFiles } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { Badge, Empty, Panel } from "@/components/ui";
import { MetroTitle } from "../MetroTitle";
import { inPoleC, metroAccess, myPoles } from "../access";
import { TIER_LABEL, tierOf } from "../poles/platoons";
import { PoleIcon } from "../PoleIcon";
import { FileCard } from "../dossiers/FileCard";
import { canOpenFile } from "../dossiers/model";
import { listMetroReports } from "../rapports/data";
import { STATUS_TONE, reportType, shownDate } from "../rapports/types";

export const metadata: Metadata = { title: "Bureau personnel" };

/** Le travail de l'agent dans la Metro : ses pôles, ses rapports, ses dossiers. */
export default async function DeskPage() {
  const me = await requireMe();
  const [a, reports] = await Promise.all([metroAccess(me), listMetroReports()]);
  const poleC = inPoleC(a);
  const files = poleC ? (await listFiles()).filter((f) => canOpenFile(me, f)) : [];
  const mine = reports.filter((r) => r.createdBy === me.username);
  const present = reports.filter((r) => r.createdBy !== me.username && r.agentIds.includes(me.username));
  const myFiles = files.filter((f) => f.createdBy === me.username && f.status === "Ouvert");
  const shared = files.filter((f) => f.allowed.includes(me.username) && f.createdBy !== me.username);
  const order = { "À corriger": 0, Brouillon: 1, Soumis: 2, Validé: 3 } as const;

  return (
    <>
      <MetroTitle title="Bureau personnel" description="Vos pôles, vos rapports et vos dossiers d'enquête." actions={myPoles(a).length > 0 && <Link href="/police/enquete/rapports/nouveau" className="btn btn-primary h-10"><FilePlus2 aria-hidden className="size-4" /> Nouveau rapport</Link>} />
      <ul className="mb-4 flex flex-wrap gap-2">
        {myPoles(a).length ? (
          myPoles(a).map((p) => {
            const r = a.poles[p.slug];
            return (
              <li key={p.slug}>
                <Link href={`/police/enquete/poles/${p.slug}`} className="flex items-center gap-2.5 card px-3 py-2 hover:bg-hover">
                  <PoleIcon slug={p.slug} size={30} />
                  <span>
                    <span className="block text-[13.5px] font-semibold">{p.name}</span>
                    <span className="block text-[12px] text-text-3">{r.tier === "command" ? "Commandement" : `${r.rank ?? "Sans grade"} · ${TIER_LABEL[tierOf(p, r.rank)]}`}</span>
                  </span>
                </Link>
              </li>
            );
          })
        ) : (
          <li className="card px-4 py-3 text-[13px] text-text-2">Vous n&apos;êtes dans aucun pôle : le chef de pôle ou le commandement peut vous y ajouter.</li>
        )}
      </ul>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={`Mes rapports (${mine.length})`} action={<Link href="/police/enquete/rapports?vue=mes" className="text-[13px] text-accent hover:underline">Tout voir</Link>}>
          {mine.length ? (
            <ul className="divide-y divide-line border-t border-line">
              {[...mine].sort((x, y) => order[x.status] - order[y.status]).slice(0, 8).map((r) => (
                <li key={r.id}>
                  <Link href={`/police/enquete/rapports/${r.id}`} className="flex items-center gap-3 px-5 py-2.5 text-[13.5px] hover:bg-hover">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{r.title}</span>
                      <span className="block truncate text-[12px] text-text-3">{r.number} · {reportType(r.type)?.label} · {shownDate(r.date)}</span>
                    </span>
                    <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Aucun rapport rédigé.</Empty>
          )}
        </Panel>
        <Panel title={`Rapports où je suis présent (${present.length})`}>
          {present.length ? (
            <ul className="divide-y divide-line border-t border-line">
              {present.slice(0, 8).map((r) => (
                <li key={r.id}>
                  <Link href={`/police/enquete/rapports/${r.id}`} className="flex items-center gap-3 px-5 py-2.5 text-[13.5px] hover:bg-hover">
                    <span className="min-w-0 flex-1 truncate">{r.title} <span className="text-text-3">· {r.number}</span></span>
                    <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Aucun rapport ne vous cite comme agent présent.</Empty>
          )}
        </Panel>
      </div>
      {poleC && (
        <>
          <h2 className="mt-6 mb-3 text-[15px] font-semibold">Mes dossiers ouverts ({myFiles.length})</h2>
          {myFiles.length ? <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{myFiles.map((f) => <li key={f.id}><FileCard file={f} /></li>)}</ul> : <p className="card px-5 py-4 text-[13px] text-text-3">Aucun dossier ouvert à votre nom.</p>}
          <h2 className="mt-6 mb-3 text-[15px] font-semibold">Dossiers partagés avec moi ({shared.length})</h2>
          {shared.length ? <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{shared.map((f) => <li key={f.id}><FileCard file={f} /></li>)}</ul> : <p className="card px-5 py-4 text-[13px] text-text-3">Aucun dossier confidentiel partagé avec vous.</p>}
        </>
      )}
    </>
  );
}
