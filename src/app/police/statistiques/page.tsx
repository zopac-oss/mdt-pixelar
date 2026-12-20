import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { listAgents, listIncidents, listReports } from "@/lib/data";
import { Gate } from "@/components/Gate";
import { nowIso } from "@/lib/me";
import { Empty, PageHeader, Panel } from "@/components/ui";
import { listRookieFiles, paSettings } from "../academy/data";

export const metadata: Metadata = { title: "Statistiques" };

const DAY = 86_400_000;
const hours = (ms: number) => (ms < DAY ? `${Math.max(1, Math.round(ms / 3_600_000))} h` : `${(ms / DAY).toFixed(1).replace(".", ",")} j`);

function Tile({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="card px-5 py-4">
      <p className="text-[12px] font-medium text-text-3 uppercase">{label}</p>
      <p className="tabular mt-1 text-[24px] font-semibold">{value}</p>
      {hint && <p className="text-[12px] text-text-3">{hint}</p>}
    </div>
  );
}

async function Stats() {
  const [reports, agents, incidents, files, settings] = await Promise.all([listReports(), listAgents(), listIncidents(), listRookieFiles(), paSettings()]);
  const now = Date.parse(nowIso());
  const since = now - 30 * DAY;
  const recent = reports.filter((r) => Date.parse(r.createdAt) >= since);
  const name = new Map(agents.map((a) => [a.id, `${a.matricule} | ${a.firstName} ${a.lastName}`]));

  // Délai entre la soumission et la décision de la Vérification procédure
  const delays: number[] = [];
  for (const r of reports) {
    const h = r.history ?? [];
    const sent = h.findLast((e) => e.action === "Soumis à la vérification");
    const decided = sent && h.find((e) => e.at > sent.at && (e.action.startsWith("Validé") || e.action === "Refusé"));
    if (sent && decided) delays.push(Date.parse(decided.at) - Date.parse(sent.at));
  }
  const avgDelay = delays.length ? delays.reduce((a, b) => a + b, 0) / delays.length : 0;
  const pending = reports.filter((r) => r.status === "Soumis");
  const oldest = pending.reduce((m, r) => Math.min(m, Date.parse(r.history?.findLast((e) => e.action === "Soumis à la vérification")?.at ?? r.createdAt)), now);

  const perAgent = new Map<string, { total: number; ok: number; refused: number }>();
  for (const r of recent) {
    const s = perAgent.get(r.authorId) ?? { total: 0, ok: 0, refused: 0 };
    s.total++;
    if (["Transmis DOJ Division", "Jugé", "Clôturé", "Validé"].includes(r.status)) s.ok++;
    if (r.history?.some((e) => e.action === "Refusé")) s.refused++;
    perAgent.set(r.authorId, s);
  }
  const ranking = [...perAgent].sort((a, b) => b[1].total - a[1].total);

  const total = settings.rookieChecks.length;
  const byFile = new Map(files.map((f) => [f.id, f]));
  const rookies = agents
    .filter((a) => a.grade === "Rookie")
    .map((a) => {
      const done = settings.rookieChecks.filter((k) => byFile.get(a.id)?.checks[k]).length;
      const days = a.since ? Math.floor((now - Date.parse(a.since)) / DAY) : 0;
      return { a, done, days, late: days >= 14 && done < total };
    })
    .sort((x, y) => Number(y.late) - Number(x.late) || y.days - x.days);

  const week = incidents.filter((i) => Date.parse(i.openedAt) >= now - 7 * DAY).length;

  return (
    <>
      <PageHeader title="Statistiques" description="Rapports, vérification et formation des rookies, sur les 30 derniers jours." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="RA rédigés" value={recent.length} hint="30 derniers jours" />
        <Tile label="RA en attente" value={pending.length} hint={pending.length ? `le plus ancien depuis ${hours(now - oldest)}` : "rien à vérifier"} />
        <Tile label="Délai de vérification" value={delays.length ? hours(avgDelay) : "-"} hint="moyenne, soumission → décision" />
        <Tile label="Incidents" value={week} hint="ouverts ces 7 derniers jours" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Panel title="RA par agent (30 jours)">
          {ranking.length ? (
            <table className="w-full text-[13.5px]">
              <thead className="text-left text-[12px] text-text-3">
                <tr className="border-b border-line">
                  <th className="px-5 py-2.5 font-medium">Agent</th>
                  <th className="py-2.5 text-right font-medium">Rédigés</th>
                  <th className="py-2.5 text-right font-medium">Validés</th>
                  <th className="px-5 py-2.5 text-right font-medium">Refusés</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {ranking.map(([id, s]) => (
                  <tr key={id}>
                    <td className="px-5 py-2.5 font-medium">{name.get(id) ?? id}</td>
                    <td className="tabular py-2.5 text-right">{s.total}</td>
                    <td className="tabular py-2.5 text-right text-ok">{s.ok}</td>
                    <td className="tabular px-5 py-2.5 text-right text-text-2">{s.refused}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty>Aucun rapport ces 30 derniers jours.</Empty>
          )}
        </Panel>

        <Panel title="Rookies en formation">
          {rookies.length ? (
            <ul className="divide-y divide-line">
              {rookies.map(({ a, done, days, late }) => (
                <li key={a.id}>
                  <Link href={`/police/academy/rookies?id=${encodeURIComponent(a.id)}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-hover">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{a.matricule} | {a.firstName} {a.lastName}</span>
                      <span className="block text-[12px] text-text-3">depuis {days} jour{days > 1 ? "s" : ""}</span>
                    </span>
                    <span className="tabular text-[13px]">{done}/{total}</span>
                    {late && <span className="rounded-full border border-warn/40 px-2 py-0.5 text-[11.5px] text-warn">En retard</span>}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Aucun rookie en formation.</Empty>
          )}
          <p className="border-t border-line px-5 py-2.5 text-[12px] text-text-3">« En retard » : 14 jours ou plus sans avoir validé tous les critères.</p>
        </Panel>
      </div>
    </>
  );
}

export default function StatistiquesPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">
        <Stats />
      </Gate>
    </Suspense>
  );
}
