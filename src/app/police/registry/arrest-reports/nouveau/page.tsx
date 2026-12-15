import Link from "next/link";
import type { Metadata } from "next";
import { activeIncidents, directory, getIncident, listCharges } from "@/lib/data";
import { options } from "./options";
import { requireMe } from "@/lib/me";
import { ReportForm, type ReportPrefill } from "./ReportForm";

export const metadata: Metadata = { title: "Nouveau rapport" };

export default async function NewReportPage({ searchParams }: PageProps<"/police/registry/arrest-reports/nouveau">) {
  const sp = await searchParams;
  const me = await requireMe();
  const [dir, inc, open] = await Promise.all([directory(), typeof sp.incident === "string" ? getIncident(sp.incident) : null, activeIncidents()]);
  const citizenId = typeof sp.citizen === "string" && dir.citizen(sp.citizen) ? sp.citizen : undefined;

  // « Rédiger le RA » depuis un incident : titre, agents et personnes pré-remplis
  const prefill: ReportPrefill = inc
    ? {
        incidentId: inc.id,
        incidentTitle: inc.title,
        title: inc.title,
        citizenIds: citizenId ? [citizenId] : inc.people.filter((p) => p.role === "Suspect" || p.role === "Complice").map((p) => p.citizenId),
        agentIds: [...new Set([me.username, ...inc.agentIds])],
      }
    : { title: "", citizenIds: citizenId ? [citizenId] : [], agentIds: [me.username] };

  return (
    <>
      <Link href="/police/registry/arrest-reports" className="mb-3 inline-flex text-[13px] text-text-3 transition-colors hover:text-text-2">
        ← Rapports d&apos;arrestation
      </Link>
      <ReportForm prefill={prefill} {...options(dir)} charges={listCharges()} incidents={open.map((i) => ({ id: i.id, title: i.title, location: i.location }))} />
    </>
  );
}
