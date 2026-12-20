import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, FilePlus2, Lock, Users } from "lucide-react";
import { directory, fullName } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/cn";
import { PLATOONS, TIER_LABEL, tierOf } from "./poles/platoons";
import { canReviewPole, canSeePole, listMetroMembers, metroAccess, myPoles } from "./access";
import { PoleIcon } from "./PoleIcon";
import { canReadReport, listMetroReports } from "./rapports/data";
import { STATUS_TONE, reportType } from "./rapports/types";

export const metadata: Metadata = { title: "Metropolitan Division" };

/** Accueil de la Metro : l'organigramme de la division, cliquable, puis le travail en attente. */
export default async function MetroHome() {
  const me = await requireMe();
  const [a, dir, records, reports] = await Promise.all([metroAccess(me), directory(), listMetroMembers(), listMetroReports()]);
  const active = dir.agents.filter((x) => x.status !== "Suspendu");
  const co = active.filter((x) => x.profile?.commands.includes("Metropolitan Division"));
  const aco = active.filter((x) => records.some((r) => r.id === x.id && r.aco) && x.profile?.divisions.includes("Metropolitan Division"));
  const rank = new Map(records.map((r) => [r.id, r.ranks]));
  const readable = reports.filter((r) => canReadReport(me, a, r));
  const reviewable: string[] = [];
  for (const p of PLATOONS) if (await canReviewPole(me, a, p.slug)) reviewable.push(p.slug);
  const toReview = readable.filter((r) => r.status === "Soumis" && reviewable.includes(r.pole) && (r.createdBy !== me.username || a.command));
  const mine = readable.filter((r) => r.createdBy === me.username && r.status !== "Validé");

  return (
    <>
      <header className="mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-accent">LSPD · ORGANIGRAMME</p>
          <h1 className="text-[24px] font-semibold tracking-tight">Metropolitan Division</h1>
          <p className="text-[13px] text-text-2">Enquêtes criminelles · opérations tactiques · équipe K9 · déminage · protection exécutive</p>
        </div>
        <Link href="/police/enquete/membres" className="btn btn-ghost h-10"><Users aria-hidden className="size-4" /> Membres</Link>
        {myPoles(a).length > 0 && <Link href="/police/enquete/rapports/nouveau" className="btn btn-primary h-10"><FilePlus2 aria-hidden className="size-4" /> Nouveau rapport</Link>}
      </header>

      {/* Commandement */}
      <section aria-label="Commandement" className="mx-auto grid max-w-[640px] gap-2 sm:grid-cols-2">
        {[
          { label: "Captain II · Commanding Officer", who: co },
          { label: "Captain I · Assistant CO", who: aco },
        ].map((c) => (
          <div key={c.label} className="card flex items-center gap-3 px-4 py-2.5">
            <PoleIcon slug="command" size={34} />
            <div className="min-w-0">
              <p className="text-[11.5px] font-semibold tracking-wide text-text-3 uppercase">{c.label}</p>
              <p className="truncate text-[13.5px] font-medium">{c.who.length ? c.who.map((x) => `${x.matricule} | ${fullName(x)}`).join(", ") : "Vacant"}</p>
            </div>
          </div>
        ))}
      </section>
      <ChevronDown aria-hidden className="mx-auto my-1 size-4 text-text-3" />

      {/* Pôles */}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {PLATOONS.map((p) => {
          const members = active.filter((x) => x.profile?.roles.includes(p.role));
          const lead = members.find((x) => rank.get(x.id)?.[p.slug] === p.ranks[0]);
          const right = a.poles[p.slug];
          const open = canSeePole(a, p.slug);
          const pending = toReview.filter((r) => r.pole === p.slug).length;
          const body = (
            <>
              <div className="flex items-center gap-2.5">
                <PoleIcon slug={p.slug} size={36} />
                <div className="min-w-0">
                  <p className="text-[15px] leading-tight font-bold tracking-wide">{p.name.toUpperCase()}</p>
                  <p className="text-[11px] leading-tight font-medium text-text-3 uppercase">{p.unit}</p>
                </div>
              </div>
              <p className="mt-2 text-[12.5px] text-text-2">{p.mission}</p>
              <dl className="mt-2.5 space-y-0.5 border-t border-line pt-2 text-[12px]">
                <div className="flex justify-between gap-2"><dt className="text-text-3">Chef</dt><dd className="truncate">{lead ? fullName(lead) : "Vacant"}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-text-3">Effectif</dt><dd className="tabular">{members.length}</dd></div>
              </dl>
              <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2.5">
                {open ? (
                  <Badge tone="accent">{right.tier === "command" ? "Commandement" : right.rank ?? TIER_LABEL[tierOf(p, right.rank)]}</Badge>
                ) : (
                  <span className="flex items-center gap-1 text-[12px] text-text-3"><Lock aria-hidden className="size-3.5" /> Réservé au pôle</span>
                )}
                {pending > 0 && <Badge tone="warn">{pending} à valider</Badge>}
              </div>
            </>
          );
          return (
            <li key={p.slug}>
              {open ? (
                <Link href={`/police/enquete/poles/${p.slug}`} className="flex h-full flex-col card px-3.5 py-3 transition-colors duration-150 hover:border-accent hover:bg-hover">{body}</Link>
              ) : (
                <div className={cn("flex h-full flex-col card px-3.5 py-3 opacity-75")}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <ReportList title="À valider" empty={reviewable.length ? "Rien à valider." : "La validation revient à l'encadrement des pôles."} reports={toReview} href="/police/enquete/rapports?vue=a-valider" name={dir.agentName} />
        <ReportList title="Mes rapports en cours" empty="Aucun brouillon ni rapport en attente." reports={mine} href="/police/enquete/rapports?vue=mes" name={dir.agentName} />
      </div>
    </>
  );
}

function ReportList({ title, empty, reports, href, name }: { title: string; empty: string; reports: Awaited<ReturnType<typeof listMetroReports>>; href: string; name: (id: string) => string }) {
  return (
    <section className="card">
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <h2 className="text-[14px] font-semibold">{title} <span className="tabular text-text-3">({reports.length})</span></h2>
        <Link href={href} className="text-[12.5px] text-accent hover:underline">Tout voir</Link>
      </div>
      {reports.length ? (
        <ul className="divide-y divide-line border-t border-line">
          {reports.slice(0, 3).map((r) => (
            <li key={r.id}>
              <Link href={`/police/enquete/rapports/${r.id}`} className="flex items-center gap-3 px-4 py-2 text-[13px] hover:bg-hover">
                <span className="tabular w-24 shrink-0 text-text-3">{r.number}</span>
                <span className="min-w-0 flex-1 truncate">{r.title} <span className="text-text-3">· {reportType(r.type)?.label} · {name(r.createdBy)}</span></span>
                <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-t border-line px-4 py-3 text-[12.5px] text-text-3">{empty}</p>
      )}
    </section>
  );
}
