import type { Metadata } from "next";
import Link from "next/link";
import { Ban, Flag, Receipt, Warehouse } from "lucide-react";
import { formatDateTime, getCharge, listSimple } from "@/lib/data";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { Plate } from "../registry/_cells";
import { listBoots, listSeizures, listTdReports } from "./data";

export const metadata: Metadata = { title: "Accueil TD" };

export default async function TrafficHome() {
  const [reports, tickets, boots, seizures] = await Promise.all([listTdReports(), listSimple("ticket"), listBoots(), listSeizures()]);
  const flagged = reports.filter((r) => r.status === "Signalé");
  const unpaid = tickets.filter((t) => t.status === "À payer");
  const posed = boots.filter((b) => !b.removed);
  const impounded = seizures.filter((z) => !z.ended);

  const tiles = [
    { label: "Véhicules signalés", value: flagged.length, href: "/police/traffic/signalement", icon: Flag },
    { label: "Tickets à payer", value: unpaid.length, href: "/police/registry/tickets", icon: Receipt },
    { label: "Sabots posés", value: posed.length, href: "/police/traffic/sabots", icon: Ban },
    { label: "En fourrière", value: impounded.length, href: "/police/traffic/saisies", icon: Warehouse },
  ];

  const activity = [
    ...reports.map((r) => ({ at: r.createdAt, plate: r.plate, text: `Signalé : ${r.reason}`, by: r.by })),
    ...tickets.filter((t) => t.plate).map((t) => ({ at: t.createdAt, plate: t.plate!, text: `Ticket : ${getCharge(t.charge ?? "")?.label ?? "Contravention"}`, by: t.createdBy })),
    ...boots.map((b) => ({ at: b.createdAt, plate: b.plate, text: `Sabot posé · ${b.place}`, by: b.by })),
    ...seizures.map((z) => ({ at: z.createdAt, plate: z.plate, text: `Saisi : ${z.reason}`, by: z.by })),
    ...seizures.flatMap((z) => (z.ended ? [{ at: z.ended.at, plate: z.plate, text: `Sortie de fourrière · ${z.ended.outcome.toLowerCase()}`, by: z.ended.by }] : [])),
    ...boots.flatMap((b) => (b.removed ? [{ at: b.removed.at, plate: b.plate, text: `Sabot retiré${b.removed.paid ? " · amende payée" : ""}`, by: b.removed.by }] : [])),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8);

  return (
    <>
      <PageHeader title="Traffic Division" description="Véhicules signalés, tickets routiers, sabots et saisies." />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="flex items-center gap-4 card px-5 py-4 transition-colors duration-150 hover:bg-hover">
            <span className="grid size-10 place-items-center rounded-md bg-accent-soft text-accent">
              <t.icon aria-hidden className="size-5" />
            </span>
            <span>
              <span className="tabular block text-[22px] font-semibold leading-tight">{t.value}</span>
              <span className="block text-[13px] text-text-2">{t.label}</span>
            </span>
          </Link>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Derniers véhicules signalés" action={<Link href="/police/traffic/signalement" className="text-[13px] text-accent hover:underline">Tout voir</Link>}>
          {reports.length ? (
            <ul className="divide-y divide-line">
              {reports.slice(0, 6).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3 text-[13.5px]">
                  <Plate>{r.plate}</Plate>
                  <span className="min-w-[min(100%,9rem)] flex-1 truncate">{[r.model, r.color].filter(Boolean).join(" · ") || "Véhicule inconnu"}</span>
                  <Badge tone={r.reason === "Volé" || r.reason === "Recherché" ? "danger" : "warn"}>{r.reason}</Badge>
                  <span className="hidden text-[12.5px] text-text-3 sm:inline">{formatDateTime(r.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Aucun véhicule signalé.</Empty>
          )}
        </Panel>
        <Panel title="Dernières activités">
          {activity.length ? (
            <ul className="divide-y divide-line">
              {activity.map((a, i) => (
                <li key={i} className="px-5 py-3 text-[13.5px]">
                  <span className="flex items-center gap-2">
                    <Plate>{a.plate}</Plate>
                    <span className="truncate">{a.text}</span>
                  </span>
                  <span className="mt-1 block text-[12px] text-text-3">{formatDateTime(a.at)} · {a.by}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Rien pour l&apos;instant.</Empty>
          )}
        </Panel>
      </div>
    </>
  );
}
