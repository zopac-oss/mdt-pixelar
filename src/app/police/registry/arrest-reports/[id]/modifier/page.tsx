import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { activeIncidents, directory, getIncident, getReport, listCharges } from "@/lib/data";
import { ReportForm } from "../../nouveau/ReportForm";
import { options } from "../../nouveau/options";

export const metadata: Metadata = { title: "Modifier le rapport" };

export default async function EditReportPage({ params }: PageProps<"/police/registry/arrest-reports/[id]/modifier">) {
  const { id } = await params;
  const [r, dir, open] = await Promise.all([getReport(id), directory(), activeIncidents()]);
  if (!r) notFound();
  const linked = r.incidentId ? await getIncident(r.incidentId) : null;
  return (
    <>
      <Link href={`/police/registry/arrest-reports/${r.id}`} className="mb-3 inline-flex text-[13px] text-text-3 transition-colors hover:text-text-2">
        ← {r.number}
      </Link>
      <ReportForm
        prefill={{ id: r.id, number: r.number, incidentId: r.incidentId, incidentTitle: linked?.title, title: r.title, citizenIds: r.citizenIds, agentIds: r.agentIds, charges: r.charges, facts: r.facts, seized: r.seized, weapons: r.weapons }}
        {...options(dir)}
        charges={listCharges()}
        incidents={open.map((i) => ({ id: i.id, title: i.title, location: i.location }))}
      />
    </>
  );
}
