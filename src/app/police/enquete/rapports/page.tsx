import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus2, Users } from "lucide-react";
import { directory } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { Badge } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { cn } from "@/lib/cn";
import { MetroTitle } from "../MetroTitle";
import { canReviewPole, metroAccess, myPoles } from "../access";
import { PLATOONS, platoon } from "../poles/platoons";
import { canReadReport, listMetroReports } from "./data";
import { REPORT_STATUS, STATUS_TONE, reportType, shownDate } from "./types";

export const metadata: Metadata = { title: "Rapports Metro" };

const pill = (on: boolean) => cn("flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] text-text-2 hover:bg-hover", on ? "border-accent bg-accent-soft font-medium text-text" : "border-line");

export default async function MetroReportsPage({ searchParams }: PageProps<"/police/enquete/rapports">) {
  const sp = await searchParams;
  const me = await requireMe();
  const [a, all, dir] = await Promise.all([metroAccess(me), listMetroReports(), directory()]);
  const readable = all.filter((r) => canReadReport(me, a, r));
  const reviewable = new Set<string>();
  for (const p of PLATOONS) if (await canReviewPole(me, a, p.slug)) reviewable.add(p.slug);
  const toReview = readable.filter((r) => r.status === "Soumis" && reviewable.has(r.pole) && (r.createdBy !== me.username || a.command));
  const pole = platoon(String(sp.pole ?? ""))?.slug;
  const view = String(sp.vue ?? "");
  const shown = (view === "a-valider" ? toReview : view === "mes" ? readable.filter((r) => r.createdBy === me.username) : readable).filter((r) => !pole || r.pole === pole);
  const poles = myPoles(a);
  const q = (o: Record<string, string | undefined>) => {
    const s = new URLSearchParams(Object.entries({ pole, vue: view || undefined, ...o }).filter(([, v]) => v) as [string, string][]).toString();
    return s ? `?${s}` : "?";
  };

  return (
    <>
      <MetroTitle
        title="Rapports Metro"
        count={readable.length}
        description="Rapports de vos Platoons, validés par leur encadrement."
        actions={<div className="flex gap-2"><Link href="/police/enquete/membres" className="btn btn-ghost h-10"><Users aria-hidden className="size-4" /> Membres</Link>{poles.length > 0 && <Link href={`/police/enquete/rapports/nouveau${pole ? `?pole=${pole}` : ""}`} className="btn btn-primary h-10"><FilePlus2 aria-hidden className="size-4" /> Nouveau rapport</Link>}</div>}
      />
      <nav aria-label="Filtrer les rapports" className="mb-4 flex flex-wrap items-center gap-1.5">
        <Link href={q({ vue: undefined })} className={pill(!view)}>Tous</Link>
        <Link href={q({ vue: "mes" })} className={pill(view === "mes")}>Mes rapports</Link>
        {reviewable.size > 0 && (
          <Link href={q({ vue: "a-valider" })} className={pill(view === "a-valider")}>
            À valider <span className={cn("tabular rounded px-1.5 text-[11.5px]", toReview.length ? "bg-warn-soft text-warn" : "text-text-3")}>{toReview.length}</span>
          </Link>
        )}
        <span aria-hidden className="mx-1.5 h-5 w-px bg-line" />
        <Link href={q({ pole: undefined })} className={pill(!pole)}>Tous les pôles</Link>
        {poles.map((p) => <Link key={p.slug} href={q({ pole: p.slug })} className={pill(pole === p.slug)}><span aria-hidden className="size-2 rounded-full" style={{ background: p.color }} />{p.name}</Link>)}
      </nav>
      <DataTable
        searchPlaceholder="Rechercher par numéro, titre, lieu, modèle…"
        filters={[...REPORT_STATUS]}
        columns={[{ label: "Numéro", className: "w-32" }, { label: "Rapport" }, { label: "Pôle", className: "w-28" }, { label: "Date" }, { label: "Statut", className: "w-28" }]}
        rows={shown.map((r) => {
          const t = reportType(r.type);
          const p = platoon(r.pole);
          return {
            id: r.id,
            href: `/police/enquete/rapports/${r.id}`,
            filter: r.status,
            date: r.date,
            agent: dir.agentName(r.createdBy),
            search: `${r.number} ${r.title} ${r.place ?? ""} ${t?.label ?? ""} ${p?.name ?? ""} ${dir.agentName(r.createdBy)}`,
            cells: [
              <span key="n" className="tabular font-medium">{r.number}</span>,
              <span key="t" className="block min-w-0">
                <span className="block truncate font-medium">{r.title}</span>
                <span className="block truncate text-[12px] text-text-3">{t?.label} · {dir.agentName(r.createdBy)}</span>
              </span>,
              <span key="p" className="flex items-center gap-1.5 whitespace-nowrap text-text-2"><span aria-hidden className="size-2 rounded-full" style={{ background: p?.color }} />{p?.name}</span>,
              <span key="d" className="tabular whitespace-nowrap text-text-2">{shownDate(r.date)}</span>,
              <Badge key="s" tone={STATUS_TONE[r.status]}>{r.status}</Badge>,
            ],
          };
        })}
        empty={view === "a-valider" ? "Aucun rapport à valider." : "Aucun rapport. Créez le premier avec « Nouveau rapport »."}
      />
    </>
  );
}
