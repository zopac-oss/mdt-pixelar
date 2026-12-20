import type { Metadata } from "next";
import Link from "next/link";
import { Map as MapIcon, Plus } from "lucide-react";
import { directory, listSimple } from "@/lib/data";
import { inDivision, requireMe } from "@/lib/me";
import { list } from "@/lib/store";
import { canCreatePlan, canSeePlan } from "./access";
import { OldPlans } from "./OldPlans";
import { PlanList } from "./PlanList";
import type { OpPlan, PlanCard } from "./types";

export const metadata: Metadata = { title: "Plans opérationnels" };

/** Plans opérationnels dessinés : la Metropolitan Division les crée, tout le monde lit les plans publics. */
export default async function PlansPage() {
  const me = await requireMe();
  const [plans, old, dir] = await Promise.all([list<OpPlan>("op-plan"), listSimple("plan"), directory()]);
  const create = canCreatePlan(me);
  const cards: PlanCard[] = plans
    .filter((p) => canSeePlan(me, p))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((p) => ({
      id: p.id,
      title: p.title,
      status: p.status,
      version: p.version,
      createdBy: p.createdBy,
      updatedAt: p.updatedAt,
      slides: p.slides.length,
      author: dir.agentName(p.createdBy),
      mine: p.createdBy === me.username,
    }));
  const oldPlans = old.filter((d) => d.status !== "Archivé");

  return (
    <>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-[var(--radius)] border border-line-strong bg-accent-soft text-accent">
            <MapIcon aria-hidden className="size-5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-accent uppercase">Outils opérationnels</p>
            <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Plans opérationnels</h1>
          </div>
        </div>
        {create && (
          <Link href="/police/plans/nouveau" className="btn btn-primary h-10">
            <Plus aria-hidden className="size-4" />
            Créer un plan
          </Link>
        )}
      </header>

      <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Quel plan souhaitez-vous ouvrir ?</h2>
      <p className="mt-1 mb-6 text-[13.5px] text-text-2">
        {create ? "Retrouvez un plan existant pour le consulter ou le modifier, ou créez un nouveau dispositif." : "Retrouvez les dispositifs préparés par la Metropolitan Division."}
      </p>

      <PlanList plans={cards} create={create} />

      {oldPlans.length > 0 && <OldPlans plans={oldPlans} metro={inDivision(me, "Metropolitan Division")} />}
    </>
  );
}
