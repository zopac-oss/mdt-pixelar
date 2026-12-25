import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { FileSearch, Home, UserRound } from "lucide-react";
import { directory, formatDate, listReports } from "@/lib/data";
import { WARRANT_REQUEST_STATUSES, type WarrantRequest } from "@/lib/data/types";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { list } from "@/lib/store";
import { isHighRank, isOfficer, requireMe } from "@/lib/me";
import { can } from "@/lib/service";
import { RowDelete } from "@/app/police/registry/RowDelete";
import { deleteRequest } from "./actions";
import { cn } from "@/lib/cn";
import { photoSrc } from "@/lib/photo";
import Loading from "../../loading";
import { RequestModal } from "./MandateForms";
import { MandateTabs } from "@/components/MandateTabs";
import { STATUS_TONE, progress } from "./progress";

export const metadata: Metadata = { title: "Mandats" };

const FILTERS = [{ id: "", label: "Tous" }, ...WARRANT_REQUEST_STATUSES.map((s) => ({ id: s, label: s }))];

export default function MandatesPage({ searchParams }: PageProps<"/police/justice/mandats">) {
  return (
    <Suspense fallback={<><PageHeader title="Mandats" /><Loading /></>}>
      <Mandates searchParams={searchParams} />
    </Suspense>
  );
}

async function Mandates({ searchParams }: Pick<PageProps<"/police/justice/mandats">, "searchParams">) {
  const sp = await searchParams;
  const [me, all, dir, reports] = await Promise.all([requireMe(), list<WarrantRequest>("warrant-request"), directory(), listReports()]);
  const canDelete = await can(me, "/police/justice/mandats", "admin", isHighRank(me));
  const sorted = all.sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  const current = FILTERS.find((f) => f.id === sp.statut)?.id ?? "";
  const rows = current ? sorted.filter((w) => w.status === current) : sorted;

  return (
    <>
      <PageHeader
        title="Mandats"
        description="Demandes de mandat : le procureur les valide ou les renvoie, puis un juge les accorde ou les refuse."
        actions={
          isOfficer(me) ? (
            <RequestModal
              citizens={dir.citizens.map((c) => ({ value: c.id, label: dir.citizenName(c.id) }))}
              reports={reports.filter((r) => r.status !== "Brouillon").slice(0, 200).map((r) => ({ value: r.id, label: `${r.number} · ${r.title}` }))}
            />
          ) : undefined
        }
      />
      <MandateTabs current="demandes" />
      <div className="card">
        <nav aria-label="Filtrer par statut" className="flex flex-wrap gap-1 border-b border-line px-3 py-2.5">
          {FILTERS.map((f) => {
            const n = f.id ? sorted.filter((w) => w.status === f.id).length : sorted.length;
            const on = f.id === current;
            return (
              <Link
                key={f.id || "tous"}
                href={f.id ? `/police/justice/mandats?statut=${encodeURIComponent(f.id)}` : "/police/justice/mandats"}
                replace
                scroll={false}
                aria-current={on ? "page" : undefined}
                className={cn("flex h-8 items-center gap-2 rounded-md px-3 text-[13px] transition-colors duration-150", on ? "bg-raised font-medium text-text" : "text-text-2 hover:bg-hover hover:text-text")}
              >
                {f.label}
                <span className="tabular text-[12px] text-text-3">{n}</span>
              </Link>
            );
          })}
        </nav>
        {rows.length ? (
          <ul className="divide-y divide-line">
            {rows.map((w) => {
              const steps = progress(w);
              const Icon = w.kind === "Mandat de perquisition" ? Home : w.kind === "Mandat de réquisition" ? FileSearch : UserRound;
              const c = dir.citizen(w.citizenId);
              const photo = c ? photoSrc("citizen", c.id, c.photo) : undefined;
              return (
                <li key={w.id} className="row-link relative flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 sm:flex-nowrap">
                  {/* Photo de la personne visée (sans photo : le pictogramme du type de mandat) */}
                  <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-md bg-raised text-text-2 ring-1 ring-line">
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt="" className="size-full object-cover" />
                    ) : (
                      <Icon aria-hidden className="size-5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1 max-sm:basis-[calc(100%-60px)]">
                    <Link href={`/police/justice/mandats/${w.id}`} className="block text-[14px] font-semibold after:absolute after:inset-0 sm:truncate">
                      {w.kind} contre {dir.citizenName(w.citizenId)}
                    </Link>
                    <span className="block text-[12.5px] text-text-3 sm:truncate">
                      {w.reason} · demandé par {dir.agentName(w.requestedBy)} le {formatDate(w.requestedAt)}
                    </span>
                  </div>
                  <span aria-hidden className="hidden gap-1 md:flex">
                    {steps.map((s) => (
                      <span key={s.label} className={cn("h-1 w-5 rounded-full", s.bad ? "bg-danger" : s.done ? "bg-accent" : "bg-line-strong")} />
                    ))}
                  </span>
                  <Badge tone={STATUS_TONE[w.status]} className="shrink-0">{w.status}</Badge>
                  <span className="shrink-0 font-mono text-[12px] text-text-3">{w.number}</span>
                  {canDelete && <RowDelete action={deleteRequest.bind(null, w.id, false)} label={`la demande ${w.number}`} />}
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>{current ? "Aucune demande avec ce statut." : "Aucune demande de mandat pour l'instant."}</Empty>
        )}
      </div>
    </>
  );
}
