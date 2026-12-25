import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { directory, formatDate, formatMoney, fullName, listReports, listStatements } from "@/lib/data";
import { Avatar, Empty, PageHeader } from "@/components/ui";
import { Gate } from "@/components/Gate";
import { Tabs } from "@/components/Tabs";
import { photoSrc } from "@/lib/photo";
import { canReview, requireMe } from "@/lib/me";
import Loading from "../../loading";
import { ReportTable, dojSentence } from "../ReportTable";

export const metadata: Metadata = { title: "Procureur" };

export default function ProsecutorPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Gate rule={{ role: "Procureur" }}>
        <PageHeader title="Espace Procureur" description="Les rapports où vous êtes désigné procureur, en consultation. Après une comparution immédiate (CI), vous requérez une peine, puis le juge désigné juge le dossier." />
        <Content />
      </Gate>
    </Suspense>
  );
}

const th = "py-3 pr-4 text-left text-[11.5px] font-semibold uppercase tracking-wide text-text-3";

async function Content() {
  const [me, reports, dir, statements] = await Promise.all([requireMe(), listReports(), directory(), listStatements()]);
  // Le procureur ne voit que les rapports où il est désigné (le DOJ voit tout)
  const mine = canReview(me) ? reports : reports.filter((r) => r.doj?.prosecutor === me.username);
  const sent = mine.filter((r) => ["Transmis DOJ Division", "Jugé", "Clôturé"].includes(r.status) && (r.status === "Transmis DOJ Division" || r.dojStatus || r.judgement));
  const open = sent.filter((r) => r.status === "Transmis DOJ Division");
  const waiting = open.filter((r) => r.dojStatus !== "Classé sans suite");
  const complaints = statements.filter((s) => s.kind === "Plainte");

  // Dossiers : un par individu, avec ses rapports encore au DOJ.
  const files = new Map<string, typeof open>();
  for (const r of open) for (const cid of r.citizenIds) files.set(cid, [...(files.get(cid) ?? []), r]);
  const fileRows = [...files.entries()].map(([cid, rs]) => {
    const total = rs.reduce((a, r) => { const s = dojSentence(r); return { fine: a.fine + s.fine, minutes: a.minutes + s.minutes }; }, { fine: 0, minutes: 0 });
    const last = rs.map((r) => r.createdAt).sort().at(-1)!;
    return { cid, c: dir.citizen(cid), rs, total, last };
  }).sort((a, b) => b.last.localeCompare(a.last));

  return (
    <Tabs
      initial="rapports"
      tabs={[
        {
          id: "dossiers",
          label: "Dossiers d'arrestation",
          count: fileRows.length,
          content: fileRows.length ? (
            <div className="card relative @container/stack">
              <table className="@max-[720px]/stack:stacked w-full">
                <thead className="border-b border-line">
                  <tr>
                    <th scope="col" className={`${th} pl-5`}>Individu</th>
                    <th scope="col" className={th}>Rapports à la DOJ Division</th>
                    <th scope="col" className={th}>Amende totale</th>
                    <th scope="col" className={th}>Peine totale</th>
                    <th scope="col" className={th}>Dernier rapport</th>
                    <th scope="col" className={`${th} pr-5`}><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {fileRows.map(({ cid, c, rs, total, last }) => {
                    const name = c ? fullName(c) : "Inconnu";
                    return (
                      <tr key={cid}>
                        <td className="py-3.5 pr-4 pl-5">
                          <div className="flex items-center gap-3">
                            <Avatar name={name} size={32} photo={c ? photoSrc("citizen", c.id, c.photo) : undefined} />
                            <span className="text-[13.5px] font-semibold">{name}</span>
                          </div>
                        </td>
                        <td data-label="Rapports" className="py-3.5 pr-4 text-[13px]">
                          {rs.map((r) => (
                            <Link key={r.id} href={`/police/registry/arrest-reports/${r.id}`} className="block font-mono text-[12.5px] text-accent-ink hover:underline">{r.number}</Link>
                          ))}
                        </td>
                        <td data-label="Amende totale" className="tabular py-3.5 pr-4 text-[13px]">{formatMoney(total.fine)}</td>
                        <td data-label="Peine totale" className="tabular py-3.5 pr-4 text-[13px]">{total.minutes} min</td>
                        <td data-label="Dernier rapport" className="tabular py-3.5 pr-4 text-[13px] text-text-2">{formatDate(last)}</td>
                        <td className="py-3.5 pr-5 text-right">
                          {c && (
                            <Link href={`/police/citizens/${c.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium text-text-2 hover:bg-hover hover:text-text">
                              <ExternalLink aria-hidden className="size-3.5" />Fiche
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="card"><Empty>Aucun individu avec un rapport à la DOJ Division.</Empty></div>
          ),
        },
        { id: "rapports", label: "Rapports d'arrestation", count: sent.length, content: <ReportTable reports={sent} dir={dir} mode="procureur" me={me.username} empty="Aucun rapport où vous êtes désigné procureur." /> },
        { id: "attente", label: "Attente de jugement", count: waiting.length, content: <ReportTable reports={waiting} dir={dir} mode="procureur" me={me.username} empty="Aucun dossier en attente de jugement. Un délit majeur ou un crime y arrive dès sa validation." /> },
        {
          id: "plaintes",
          label: "Plaintes",
          count: complaints.length,
          content: complaints.length ? (
            <div className="card relative @container/stack">
              <table className="@max-[720px]/stack:stacked w-full">
                <thead className="border-b border-line">
                  <tr>
                    <th scope="col" className={`${th} pl-5`}>Plaignant</th>
                    <th scope="col" className={th}>Résumé</th>
                    <th scope="col" className={th}>Date</th>
                    <th scope="col" className={`${th} pr-5`}>Prise par</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {complaints.map((s) => (
                    <tr key={s.id} className="align-top">
                      <td className="py-3.5 pr-4 pl-5 text-[13.5px] font-semibold">
                        <Link href={`/police/citizens/${s.citizenId}`} className="hover:text-accent-ink">{dir.citizenName(s.citizenId)}</Link>
                      </td>
                      <td data-label="Résumé" className="max-w-[420px] py-3.5 pr-4 text-[13px] text-text-2"><span className="line-clamp-3">{s.summary}</span></td>
                      <td data-label="Date" className="tabular py-3.5 pr-4 text-[13px] whitespace-nowrap text-text-2">{formatDate(s.date)}</td>
                      <td data-label="Prise par" className="py-3.5 pr-5 text-[13px] text-text-2">{dir.agentName(s.agentId)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="card"><Empty>Aucune plainte enregistrée.</Empty></div>
          ),
        },
      ]}
    />
  );
}
