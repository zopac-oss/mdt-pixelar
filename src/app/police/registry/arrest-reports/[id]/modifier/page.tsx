import { BackLink } from "@/components/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { activeIncidents, directory, getIncident, getReport, listCharges, listDrugs } from "@/lib/data";
import { ReportForm } from "../../nouveau/ReportForm";
import { options } from "../../nouveau/options";
import { listRaTemplates } from "@/lib/ra-templates";
import { withRole } from "@/lib/me";
import { fullName } from "@/lib/data";

export const metadata: Metadata = { title: "Modifier le rapport" };

export default async function EditReportPage({ params }: PageProps<"/police/registry/arrest-reports/[id]/modifier">) {
  const { id } = await params;
  const [r, dir, open, drugs, templates] = await Promise.all([getReport(id), directory(), activeIncidents(), listDrugs(), listRaTemplates()]);
  if (!r) notFound();
  const linked = r.incidentId ? await getIncident(r.incidentId) : null;
  // Affectation Justice : tout agent qui peut modifier le rapport
  const pick = (role: string) => withRole(dir.agents, role).map((a) => ({ id: a.id, name: `${a.matricule} | ${fullName(a)}` }));
  const doj = { prosecutors: pick("Procureur"), judges: pick("Juge"), lawyers: pick("Avocat"), current: r.doj ?? {} };
  return (
    <>
      <BackLink href={`/police/registry/arrest-reports/${r.id}`}>{r.number}</BackLink>
      <ReportForm
        templates={templates}
        prefill={{ id: r.id, number: r.number, incidentId: r.incidentId, incidentTitle: linked?.title, title: r.title, citizenIds: r.citizenIds, agentIds: r.agentIds, charges: r.charges, facts: r.facts, seized: r.seized, weapons: r.weapons }}
        {...options(dir)}
        charges={listCharges()}
        incidents={open.map((i) => ({ id: i.id, title: i.title, location: i.location }))}
        drugs={drugs.map((d) => d.name)}
        doj={doj}
      />
    </>
  );
}
