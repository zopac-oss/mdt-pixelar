import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, FilePen, MapPin, Users } from "lucide-react";
import {
  activeIncidents,
  activeWarrants,
  CURRENT_AGENT_ID,
  fullName,
  getAgent,
  getCitizen,
  listReports,
  formatDateTime,
  formatDate,
} from "@/lib/data";
import { Badge, Empty, PageHeader, Panel, StatusBadge } from "@/components/ui";

export const metadata: Metadata = { title: "Tableau de bord" };

export default function Dashboard() {
  const me = getAgent(CURRENT_AGENT_ID)!;
  const reports = listReports();
  const mine = reports.filter((r) => r.authorId === me.id && (r.status === "Refusé" || r.status === "Brouillon"));
  const toCheck = reports.filter((r) => r.status === "Soumis");
  const incidents = activeIncidents();
  const warrants = activeWarrants();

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
                  const lead = getAgent(i.leadId);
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
                            <span>Lead : {lead ? fullName(lead) : "—"}</span>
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
                  const author = getAgent(r.authorId);
                  return (
                    <li key={r.id}>
                      <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link flex items-center gap-3 px-5 py-3.5">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium">{r.title}</span>
                          <span className="block text-[12.5px] text-text-3">
                            {r.number} · {author ? fullName(author) : "—"} · {formatDateTime(r.createdAt)}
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
                  const c = getCitizen(w.citizenId);
                  return (
                    <li key={w.id}>
                      <Link href={`/police/citizens/${w.citizenId}?tab=judiciaire`} className="row-link block px-5 py-3.5">
                        <span className="block text-[13.5px] font-medium">{c ? fullName(c) : "Inconnu"}</span>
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
