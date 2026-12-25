import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Gavel, MessagesSquare, ShieldCheck, Stamp } from "lucide-react";
import { Gate } from "@/components/Gate";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { directory, formatDateTime, listReports } from "@/lib/data";
import type { Hearing, WarrantRequest } from "@/lib/data/types";
import { list } from "@/lib/store";
import { commands, nowIso, requireMe } from "@/lib/me";
import { showWhen } from "@/lib/when";
import { STATUS_TONE } from "../justice/mandats/progress";
import { DeleteHearingButton, HearingModal } from "../justice/JusticeForms";

export const metadata: Metadata = { title: "DOJ Division" };

/** Accueil du DOJ : le lien entre les agents du poste et le DOJ (parquet, juges, avocats). */
async function DivisionDoj() {
  const [me, reports, requests, hearings, dir] = await Promise.all([requireMe(), listReports(), list<WarrantRequest>("warrant-request"), list<Hearing>("hearing"), directory()]);
  const now = nowIso().slice(0, 16);
  const toCheck = reports.filter((r) => r.status === "Soumis");
  const atDoj = reports.filter((r) => r.status === "Transmis DOJ Division" && r.dojStatus !== "Jugé" && r.dojStatus !== "Classé sans suite");
  const mandates = requests.filter((w) => w.status === "Au parquet" || w.status === "Au juge" || w.status === "Renvoyé").sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  const upcoming = hearings.filter((h) => h.at >= now).sort((a, b) => a.at.localeCompare(b.at)).slice(0, 6);
  const tiles = [
    { label: "Rapports à vérifier", value: toCheck.length, href: "/police/procedure-verification", icon: ShieldCheck },
    { label: "Dossiers à la DOJ Division", value: atDoj.length, href: "/police/registry/arrest-reports", icon: Gavel },
    { label: "Mandats en cours", value: mandates.length, href: "/police/justice/mandats", icon: Stamp },
    { label: "Audiences à venir", value: upcoming.length, href: "#audiences", icon: MessagesSquare },
  ];
  const name = (id?: string) => (id ? dir.agentName(id) : "—");

  return (
    <>
      <PageHeader
        title="DOJ Division"
        description="Le lien entre les agents du poste et la justice : vérifier les rapports, suivre les dossiers et les mandats, échanger avec le parquet, les juges et les avocats."
        actions={
          <Link href="/police/justice/tchat" className="btn btn-primary h-10">
            <MessagesSquare size={16} aria-hidden /> Tchat DOJ Division
          </Link>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="card flex items-center gap-3 p-4 max-[380px]:flex-col max-[380px]:items-start transition-colors duration-150 hover:border-line-strong">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink">
              <t.icon size={18} aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="tabular block text-[22px] leading-none font-semibold">{t.value}</span>
              <span className="mt-1 block text-[12.5px] text-text-2">{t.label}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Dossiers transmis à la DOJ Division">
          {!atDoj.length && <Empty>Aucun dossier en attente à la DOJ Division.</Empty>}
          <ul className="divide-y divide-line">
            {atDoj.slice(0, 8).map((r) => (
              <li key={r.id}>
                <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link block px-5 py-3">
                  <span className="flex flex-wrap items-center gap-2 text-[13.5px]">
                    <span className="font-mono text-[12px] text-text-3">{r.number}</span>
                    <span className="min-w-0 flex-1 truncate font-medium max-sm:order-last max-sm:basis-full">{r.title}</span>
                    <Badge tone={r.dojStatus === "Attente de jugement" ? "accent" : "warn"}>{r.dojStatus ?? "En attente"}</Badge>
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-text-3">
                    Procureur : {name(r.doj?.prosecutor)} · Juge : {name(r.doj?.judge)} · Avocat : {name(r.doj?.lawyer)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Demandes de mandat en cours">
          {!mandates.length && <Empty>Aucune demande en cours.</Empty>}
          <ul className="divide-y divide-line">
            {mandates.slice(0, 8).map((w) => (
              <li key={w.id}>
                <Link href={`/police/justice/mandats/${w.id}`} className="row-link flex flex-wrap items-center gap-2 px-5 py-3 text-[13.5px]">
                  <span className="font-mono text-[12px] text-text-3">{w.number}</span>
                  <span className="min-w-[min(100%,12rem)] flex-1 max-sm:order-last max-sm:basis-full">
                    <span className="block truncate">{w.kind} · {dir.citizenName(w.citizenId)}</span>
                    <span className="block truncate text-[12px] text-text-3">Demandé le {formatDateTime(w.requestedAt)} par {name(w.requestedBy)}</span>
                  </span>
                  <Badge tone={STATUS_TONE[w.status]}>{w.status}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Audiences à venir" className="lg:col-span-2 scroll-mt-4" action={<HearingModal reports={reports.filter((r) => r.status === "Transmis DOJ Division").map((r) => ({ value: r.id, label: `${r.number} · ${r.title}` }))} />}>
          {!upcoming.length && <Empty>Aucune audience prévue.</Empty>}
          <ul className="divide-y divide-line">
            {upcoming.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-[13.5px]">
                <span className="tabular shrink-0 sm:w-[150px] text-text-2">{showWhen(h.at)}</span>
                <span className="min-w-[min(100%,14rem)] flex-1 font-medium">{h.title}</span>
                <span className="text-[12.5px] text-text-3">{h.place}</span>
                {(h.createdBy === me.username || me.roles.includes("Juge") || commands(me, "DOJ Division")) && <DeleteHearingButton id={h.id} />}
                {h.reportId && (
                  <Link href={`/police/registry/arrest-reports/${h.reportId}`} className="flex items-center gap-1 text-[12.5px] text-accent-ink hover:underline">
                    Rapport <ArrowRight size={13} aria-hidden />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}

export default function DivisionDojPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="review">
        <DivisionDoj />
      </Gate>
    </Suspense>
  );
}
