import { BackLink } from "@/components/ui";
import type { Metadata } from "next";
import { activeIncidents, directory, fullName, getIncident, listCharges, listDrugs, listGroups } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { listRaTemplates } from "@/lib/ra-templates";
import { options } from "./options";
import { requireMe, withRole } from "@/lib/me";
import { ReportForm, type ReportPrefill } from "./ReportForm";

export const metadata: Metadata = { title: "Nouveau rapport" };

export default async function NewReportPage({ searchParams }: PageProps<"/police/registry/arrest-reports/nouveau">) {
  const sp = await searchParams;
  const me = await requireMe();
  const [dir, inc, open, drugs, groups, templates] = await Promise.all([directory(), typeof sp.incident === "string" ? getIncident(sp.incident) : null, activeIncidents(), listDrugs(), listGroups(), listRaTemplates()]);
  const person = typeof sp.citizen === "string" ? dir.citizen(sp.citizen) : undefined;
  const citizenId = person ? person.id : undefined;
  // Titre affiché de l'incident (date, gangs, motif), suivi de la personne quand le RA est rédigé pour elle
  const title = inc ? incidentTitle(inc, groups) + (person ? ` - ${fullName(person)}` : "") : "";

  // Affectation Justice : tout agent qui rédige le rapport
  const pick = (role: string) => withRole(dir.agents, role).map((a) => ({ id: a.id, name: `${a.matricule} | ${fullName(a)}` }));
  const doj = { prosecutors: pick("Procureur"), judges: pick("Juge"), lawyers: pick("Avocat"), current: {} };

  // « Rédiger le RA » depuis un incident : titre, patrouille et personnes pré-remplis
  const prefill: ReportPrefill = inc
    ? {
        incidentId: inc.id,
        incidentTitle: incidentTitle(inc, groups),
        title,
        citizenIds: citizenId ? [citizenId] : inc.people.filter((p) => (p.role === "Suspect" || p.role === "Complice") && !p.citizenId.startsWith("x:")).map((p) => p.citizenId),
        // Seulement la patrouille de l’agent qui rédige (sinon lui seul), pas tous les agents de l’incident
        agentIds: [...new Set([me.username, ...((inc.patrols ?? []).find((p) => p.agentIds.includes(me.username))?.agentIds ?? [])])],
      }
    : { title: "", citizenIds: citizenId ? [citizenId] : [], agentIds: [me.username] };

  return (
    <>
      <BackLink href="/police/registry/arrest-reports">Rapports d&apos;arrestation</BackLink>
      <ReportForm templates={templates} doj={doj} key={`${inc?.id ?? ""}-${citizenId ?? ""}`} prefill={prefill} {...options(dir)} charges={listCharges()} incidents={open.map((i) => ({ id: i.id, title: incidentTitle(i, groups), location: i.location }))} drugs={drugs.map((d) => d.name)} />
    </>
  );
}
