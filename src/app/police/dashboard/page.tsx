import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, FilePen, MapPin, Users } from "lucide-react";
import { activeIncidents, activeWarrants, directory, formatDate, formatDateTime, listReports, nowIso } from "@/lib/data";
import { requireMe, canReview } from "@/lib/me";
import { Badge, Empty, PageHeader, Panel, StatusBadge } from "@/components/ui";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function Dashboard() {
  const me = await requireMe();
  const [reports, incidents, warrants, dir] = await Promise.all([listReports(), activeIncidents(), activeWarrants(), directory()]);
  const mine = reports.filter((r) => r.authorId === me.username && (r.status === "Refusé" || r.status === "Brouillon"));
  const toCheck = canReview(me) ? reports.filter((r) => r.status === "Soumis") : [];
  const myIncidents = incidents.filter((i) => i.agentIds.includes(me.username) || i.leadId === me.username);
  const weekAgo = new Date(await nowIso()).getTime() - 7 * 86400000;
  const myWeek = reports.filter((r) => r.authorId === me.username && r.status !== "Brouillon" && new Date(r.createdAt).getTime() > weekAgo);
  const myWaiting = reports.filter((r) => r.authorId === me.username && r.status === "Soumis");

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        description="Ce qui demande votre attention pendant ce service."
        actions={
          <Link href="/police/registry/arrest-reports/nouveau" className="btn btn-primary">
            <FilePen aria-hidden className="size-4" />
            Rédiger un rapport
          </Link>
        }
      />

      {/* Mon service : la carte de l'agent et ses chiffres à lui */}
      <section aria-label="Mon service" className="mb-5 grid overflow-hidden rounded-[var(--radius-lg)] border border-line bg-panel md:grid-cols-[minmax(0,1.2fr)_repeat(4,minmax(0,1fr))]">
        <Link href="/police/profil" className="row-link flex items-center gap-4 border-b border-line px-5 py-4 md:border-r md:border-b-0">
          <span className="ident grid size-12 shrink-0 place-items-center rounded-md border border-accent/40 bg-accent-soft text-[17px] font-semibold text-accent-ink">
            {me.matricule}
          </span>
          <span className="min-w-0">
            <span className="label-mono block">Mon service</span>
            <span className="block truncate font-semibold">{me.firstName} {me.lastName}</span>
            <span className="block truncate text-[12.5px] text-text-3">
              {me.grade} · {me.service}
              {me.divisions.length > 0 && ` · ${me.divisions.join(", ")}`}
            </span>
          </span>
        </Link>
        <Stat label="Mes incidents" value={myIncidents.length} href="/police/incidents" />
        <Stat label="Rapports (7 j)" value={myWeek.length} href="/police/registry/arrest-reports" />
        <Stat label="En vérification" value={myWaiting.length} href="/police/registry/arrest-reports" />
        <Stat label="À reprendre" value={mine.length} href="/police/registry/arrest-reports" tone={mine.some((r) => r.status === "Refusé") ? "danger" : undefined} />
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel
            title="Incidents en cours"
            action={
              <Link href="/police/incidents" className="text-[13px] text-accent-ink hover:underline underline-offset-4">
                Tous les incidents
              </Link>
            }
          >
            {incidents.length ? (
              <ul className="divide-y divide-line">
                {incidents.map((i) => {
                  const suspects = i.people.filter((p) => p.role === "Suspect").length;
                  const hostages = i.people.filter((p) => p.role === "Otage").length;
                  return (
                    <li key={i.id}>
                      <Link href={`/police/incidents/${i.id}`} className="row-link flex items-center gap-4 px-5 py-4">
                        <span className="relative grid size-9 shrink-0 place-items-center rounded-lg bg-danger-soft">
                          <span className="size-2 rounded-full bg-danger" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{i.title}</span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12.5px] text-text-3">
                            <span className="inline-flex items-center gap-1"><MapPin aria-hidden className="size-3.5" />{i.location}</span>
                            <span className="inline-flex items-center gap-1"><Users aria-hidden className="size-3.5" />{i.agentIds.length} agents</span>
                            <span>Lead : {dir.agentName(i.leadId)}</span>
                          </span>
                        </span>
                        <span className="flex shrink-0 gap-1.5">
                          {suspects > 0 && <Badge tone="danger">{suspects} suspect{suspects > 1 ? "s" : ""}</Badge>}
                          {hostages > 0 && <Badge tone="warn">{hostages} otage{hostages > 1 ? "s" : ""}</Badge>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>Aucun incident en cours.</Empty>
            )}
          </Panel>

          <Panel title="Mes rapports à reprendre">
            {mine.length ? (
              <ul className="divide-y divide-line">
                {mine.map((r) => (
                  <li key={r.id}>
                    <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link block px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[12.5px] text-text-3">{r.number}</span>
                        <span className="min-w-0 flex-1 truncate font-medium">{r.title}</span>
                        <StatusBadge status={r.status} />
                      </div>
                      {r.refusalReason && (
                        <p className="mt-2 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-text">
                          <span className="font-medium text-danger">Motif du refus : </span>
                          {r.refusalReason}
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Rien à reprendre. Vos rapports sont tous envoyés.</Empty>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel
            title="À vérifier"
            action={<Badge tone="accent">{toCheck.length}</Badge>}
          >
            {toCheck.length ? (
              <ul className="divide-y divide-line">
                {toCheck.map((r) => {
                  return (
                    <li key={r.id}>
                      <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link flex items-center gap-3 px-5 py-3.5">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium">{r.title}</span>
                          <span className="block text-[12.5px] text-text-3">
                            {r.number} · {dir.agentName(r.authorId)} · {formatDateTime(r.createdAt)}
                          </span>
                        </span>
                        <ArrowRight aria-hidden className="size-4 text-text-3" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>Aucun rapport en attente de vérification.</Empty>
            )}
          </Panel>

          <Panel title="Mandats actifs" action={<Badge tone="danger">{warrants.length}</Badge>}>
            {warrants.length ? (
              <ul className="divide-y divide-line">
                {warrants.map((w) => {
                  return (
                    <li key={w.id}>
                      <Link href={`/police/citizens/${w.citizenId}?tab=judiciaire`} className="row-link block px-5 py-3.5">
                        <span className="block text-[13.5px] font-medium">{dir.citizenName(w.citizenId)}</span>
                        <span className="block text-[12.5px] text-text-2">{w.reason}</span>
                        <span className="block text-[12px] text-text-3">
                          {w.issuedBy} · {formatDate(w.issuedAt)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>Aucun mandat actif.</Empty>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

function Stat({ label, value, href, tone }: { label: string; value: number; href: string; tone?: "danger" }) {
  return (
    <Link href={href} className="row-link flex flex-col justify-center border-b border-line px-5 py-4 last:border-b-0 md:border-r md:border-b-0 md:last:border-r-0">
      <span className="label-mono">{label}</span>
      <span className={`ident mt-1 text-[24px] leading-none font-semibold ${tone === "danger" && value > 0 ? "text-danger" : value > 0 ? "text-text" : "text-text-3"}`}>
        {String(value).padStart(2, "0")}
      </span>
    </Link>
  );
}
