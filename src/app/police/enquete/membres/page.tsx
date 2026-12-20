import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { listAgents } from "@/lib/data";
import { RANK_ORDER } from "@/lib/accounts";
import { Avatar, BackLink } from "@/components/ui";
import { cn } from "@/lib/cn";
import { MetroTitle } from "../MetroTitle";
import { photoSrc } from "@/lib/photo";
import { commands, isHighRank, requireMe } from "@/lib/me";
import { listMetroMembers } from "../access";
import { PLATOONS } from "../poles/platoons";
import { AcoForm } from "../poles/PoleForms";

export const metadata: Metadata = { title: "Membres de l'unité" };

/** Abréviations de grade, comme sur les badges du serveur. */
const GRADE: Record<string, string> = {
  Rookie: "RKE",
  "Officer I": "OFF-1",
  "Officer II": "OFF-2",
  "Officer III": "OFF-3",
  "SLO - Officier III + I": "SLO",
  "Sergeant I": "SGT-I",
  "Sergeant II": "SGT-II",
  Lieutenant: "LTN",
  Captain: "CPT",
};
const GRADE_TONE = (g: string) =>
  g === "Captain" ? "bg-danger text-white" : g === "Lieutenant" ? "bg-[#c27100] text-white" : g.startsWith("Sergeant") ? "bg-warn text-black" : "bg-accent text-white";

const DIVISION: Record<string, string> = {
  "Média Relation Division": "MRD",
  "Police Academy": "PA",
  "Metropolitan Division": "MD",
  "Traffic Division": "TD",
};

export default async function UnitMembersPage({ searchParams }: PageProps<"/police/enquete/membres">) {
  const pole = String((await searchParams).pole ?? "");
  const [all, records, me] = await Promise.all([listAgents(), listMetroMembers(), requireMe()]);
  const rec = new Map(records.map((r) => [r.id, r]));
  const metro = all
    .filter((a) => a.status !== "Suspendu" && a.profile?.divisions.includes("Metropolitan Division"))
    .filter((a) => a.status !== "Suspendu" && a.profile?.divisions.includes("Metropolitan Division"))
    .sort((a, b) => RANK_ORDER.indexOf(a.grade) - RANK_ORDER.indexOf(b.grade) || a.lastName.localeCompare(b.lastName, "fr"));
  const p = PLATOONS.find((x) => x.slug === pole);
  const agents = p ? metro.filter((a) => a.profile?.roles.includes(p.role)) : pole === "sans" ? metro.filter((a) => !PLATOONS.some((x) => a.profile?.roles.includes(x.role))) : metro;
  const canAco = commands(me, "Metropolitan Division") || isHighRank(me);
  const pill = (on: boolean) => cn("flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] text-text-2 hover:bg-hover", on ? "border-accent bg-accent-soft font-medium text-text" : "border-line");
  return (
    <>
      <BackLink href="/police/enquete/rapports">Rapports Metro</BackLink>
      <MetroTitle
        icon={Users}
        tone="ok"
        title="Membres de la division"
        count={metro.length}
        description="Grade LSPD, Platoons et grade dans chaque Platoon."
        actions={canAco && <AcoForm agents={metro.map((a) => ({ id: a.id, name: `${a.matricule} | ${a.firstName} ${a.lastName}` }))} current={metro.filter((a) => rec.get(a.id)?.aco).map((a) => ({ id: a.id, name: `${a.matricule} | ${a.firstName} ${a.lastName}` }))} />}
      />
      <nav aria-label="Filtrer par pôle" className="mb-4 flex flex-wrap gap-1.5">
        <Link href="?" className={pill(!pole)}>Tous <span className="tabular text-[12px] text-text-3">({metro.length})</span></Link>
        {PLATOONS.map((x) => <Link key={x.slug} href={`?pole=${x.slug}`} className={pill(pole === x.slug)}><span aria-hidden className="size-2 rounded-full" style={{ background: x.color }} />{x.name} <span className="tabular text-[12px] text-text-3">({metro.filter((a) => a.profile?.roles.includes(x.role)).length})</span></Link>)}
        <Link href="?pole=sans" className={pill(pole === "sans")}>Sans pôle</Link>
      </nav>
      {agents.length ? (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {agents.map((a) => (
            <li key={a.id}>
              <Link href={`/police/organization/agents/${a.id}`} className="flex items-center gap-3 card px-4 py-3 transition-colors duration-150 hover:border-line-strong">
                <Avatar name={`${a.firstName} ${a.lastName}`} photo={photoSrc("agent", a.id, a.profile?.photo)} size={40} />
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold">{a.firstName} {a.lastName}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <span className={cn("rounded px-1.5 py-px text-[10.5px] font-bold", GRADE_TONE(a.grade))}>{GRADE[a.grade] ?? a.grade}</span>
                    {(a.profile?.divisions ?? []).map((d) => (
                      <span key={d} className="rounded bg-raised px-1.5 py-px text-[10.5px] font-semibold text-text-2">{DIVISION[d] ?? d}</span>
                    ))}
                    <span className="tabular ml-0.5 text-[11.5px] text-text-3">{a.matricule}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {a.profile?.commands.includes("Metropolitan Division") && <span className="rounded bg-accent px-1.5 py-px text-[10.5px] font-bold text-white">CO</span>}
                    {rec.get(a.id)?.aco && <span className="rounded bg-accent px-1.5 py-px text-[10.5px] font-bold text-white">ACO</span>}
                    {PLATOONS.filter((x) => a.profile?.roles.includes(x.role)).map((x) => (
                      <span key={x.slug} className="rounded border px-1.5 py-px text-[10.5px]" style={{ borderColor: `${x.color}77`, color: x.color, background: `${x.color}14` }}>{x.name.replace("Platoon ", "")} · {rec.get(a.id)?.ranks[x.slug] ?? "sans grade"}</span>
                    ))}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="card px-6 py-10 text-center text-[13.5px] text-text-2">Aucun membre pour ce filtre.</div>
      )}
    </>
  );
}
