import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { listAgents } from "@/lib/data";
import { RANK_ORDER } from "@/lib/accounts";
import { Avatar } from "@/components/ui";
import { cn } from "@/lib/cn";
import { MetroTitle } from "../MetroTitle";
import { photoSrc } from "@/lib/photo";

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
  Deputy: "DEP",
  "Sheriff adjoint": "SHA",
  Sheriff: "SHF",
};
const GRADE_TONE = (g: string) =>
  ["Captain", "Sheriff"].includes(g) ? "bg-danger text-white" : ["Lieutenant", "Sheriff adjoint"].includes(g) ? "bg-[#c27100] text-white" : g.startsWith("Sergeant") ? "bg-warn text-black" : "bg-accent text-white";

const DIVISION: Record<string, string> = {
  "Média Relation Division": "MRD",
  "Police Academy": "PA",
  "Metropolitan Division": "MD",
  "Traffic Division": "TD",
  K9: "K9",
  "Mary Unit": "MU",
  "Air Support Division": "ASD",
};

export default async function UnitMembersPage() {
  const agents = (await listAgents())
    .filter((a) => a.status !== "Suspendu" && a.profile?.divisions.includes("Metropolitan Division"))
    .sort((a, b) => RANK_ORDER.indexOf(a.grade) - RANK_ORDER.indexOf(b.grade) || a.lastName.localeCompare(b.lastName, "fr"));
  return (
    <>
      <MetroTitle icon={Users} tone="ok" title="Membres de l'unité" count={agents.length} />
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
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="card px-6 py-10 text-center text-[13.5px] text-text-2">Aucun membre dans la Metropolitan Division.</div>
      )}
    </>
  );
}
