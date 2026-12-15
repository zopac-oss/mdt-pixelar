import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { fullName, getIncident, listAgents, listCharges, listCitizens } from "@/lib/data";
import Loading from "../../../loading";
import { ReportForm } from "./ReportForm";

export const metadata: Metadata = { title: "Nouveau rapport" };

export default function NewReportPage({ searchParams }: PageProps<"/police/registry/arrest-reports/nouveau">) {
  return (
    <>
      <Link href="/police/registry/arrest-reports" className="mb-3 inline-flex text-[13px] text-text-3 transition-colors hover:text-text-2">
        ← Rapports d&apos;arrestation
      </Link>
      <Suspense fallback={<Loading />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/police/registry/arrest-reports/nouveau">, "searchParams">) {
  const sp = await searchParams;
  const inc = typeof sp.incident === "string" ? getIncident(sp.incident) : undefined;

  // « Rédiger le RA » depuis un incident : titre, agents et personnes pré-remplis
  const prefill = inc
    ? {
        incidentTitle: inc.title,
        title: inc.title.replace(/^\d{2}\/\d{2}\/\d{4} · /, ""),
        citizenIds: inc.people.filter((p) => p.role === "Suspect" || p.role === "Complice").map((p) => p.citizenId),
        agentIds: inc.agentIds,
      }
    : { title: "", citizenIds: [], agentIds: [] };

  return (
    <ReportForm
      prefill={prefill}
      citizens={listCitizens().map((c) => ({ id: c.id, name: fullName(c), detail: c.birthDate.split("-").reverse().join("/") }))}
      agents={listAgents()
        .filter((a) => a.status === "Actif")
        .map((a) => ({ id: a.id, name: `${a.matricule} | ${fullName(a)}`, detail: `${a.grade} · ${a.service}` }))}
      charges={listCharges()}
    />
  );
}
