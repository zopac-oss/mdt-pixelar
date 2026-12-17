import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Lock, LockOpen, Trash2 } from "lucide-react";
import { directory, formatDateTime, getIncident, listGroups } from "@/lib/data";
import { get } from "@/lib/store";
import { canFlagCitizen, isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";
import { canReadIncidentReport } from "../types";
import { incidentTitle } from "@/lib/data/incident-title";
import { BackLink, Badge, Field, PageHeader, Panel } from "@/components/ui";
import { ConfirmAction } from "@/components/ConfirmAction";
import { deleteIncidentReport, toggleIncidentReport } from "../actions";
import type { IncidentReport } from "../types";

export const metadata: Metadata = { title: "Rapport d'incident" };

export default async function IncidentReportPage({ params }: PageProps<"/police/registry/incidents/[id]">) {
  const { id } = await params;
  const [me, r, dir, groups] = await Promise.all([requireMe(), get<IncidentReport>("incident-report", id), directory(), listGroups()]);
  if (!r || !canReadIncidentReport(r, me, canFlagCitizen(me))) notFound();
  const linked = r.incidentId ? await getIncident(r.incidentId) : undefined;
  const mine = r.createdById === me.username || isHighRank(me);
  const canDelete = await can(me, "/police/registry/incidents", "admin", isHighRank(me));
  return (
    <>
      <BackLink href="/police/registry/incidents">Registre des incidents</BackLink>
      <PageHeader
        title={`${r.number} · ${r.type}`}
        description={`Faits du ${formatDateTime(new Date(r.at).toISOString())}${r.place ? `, ${r.place}` : ""}. Déclaré par ${r.createdBy}.`}
        actions={
          <>
            <Badge tone={r.status === "Clos" ? "neutral" : "warn"}>{r.status}</Badge>
            {mine && (
              <ConfirmAction action={toggleIncidentReport.bind(null, r.id)}>
                {r.status === "Clos" ? <><LockOpen aria-hidden className="size-4" />Rouvrir</> : <><Lock aria-hidden className="size-4" />Clore</>}
              </ConfirmAction>
            )}
            {canDelete && (
              <ConfirmAction danger action={deleteIncidentReport.bind(null, r.id)} ask={`Supprimer le rapport ${r.number} ? Une copie reste dans le journal.`} label="Supprimer le rapport">
                <Trash2 aria-hidden className="size-4" />
              </ConfirmAction>
            )}
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Panel title="Déroulé des faits">
          <div className="rich px-5 py-4 text-[13.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: r.story }} />
        </Panel>
        <div className="grid content-start gap-5">
          <Panel title="Informations">
            <div className="grid gap-3 px-5 py-4">
              <Field label="Type">{r.type}</Field>
              <Field label="Lieu">{r.place ?? "Non précisé"}</Field>
              <Field label="Incident actif lié">
                {linked ? <Link href={`/police/incidents/${linked.id}`} className="text-accent-ink hover:underline">{incidentTitle(linked, groups)}</Link> : "Aucun"}
              </Field>
            </div>
          </Panel>
          <Panel title={`Agents concernés (${r.agentIds.length})`}>
            {r.agentIds.length ? (
              <ul className="divide-y divide-line">
                {r.agentIds.map((a) => (
                  <li key={a} className="px-5 py-2.5 text-[13.5px]">
                    <Link href={`/police/organization/agents/${a}`} className="hover:text-accent-ink">{dir.agentName(a)}</Link>
                  </li>
                ))}
              </ul>
            ) : <p className="px-5 py-4 text-[13px] text-text-3">Aucun agent noté.</p>}
          </Panel>
        </div>
      </div>
      {r.photos.length > 0 && (
        <div className="mt-5">
          <Panel title={`Photos (${r.photos.length})`}>
            <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3">
              {r.photos.map((p, i) => (
                <div key={i} className="overflow-hidden rounded-md border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p} alt={`Photo ${i + 1} du rapport ${r.number}`} className="aspect-video w-full object-cover" />
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}
    </>
  );
}
