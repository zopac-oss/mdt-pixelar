import { notFound } from "next/navigation";
import { Suspense } from "react";
import Loading from "../../loading";
import { directory } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { get } from "@/lib/store";
import { canCreatePlan, canDeletePlan, canEditPlan, canSeePlan } from "../access";
import { Editor } from "../Editor";
import type { OpPlan } from "../types";

export async function generateMetadata({ params }: PageProps<"/police/plans/[id]">) {
  const { id } = await params;
  if (id === "nouveau") return { title: "Nouveau plan" };
  const p = await get<OpPlan>("op-plan", id);
  return { title: p ? p.title : "Plan introuvable" };
}

export default function PlanPage({ params }: PageProps<"/police/plans/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <PlanView params={params} />
    </Suspense>
  );
}

async function PlanView({ params }: Pick<PageProps<"/police/plans/[id]">, "params">) {
  const { id } = await params;
  const me = await requireMe();
  if (id === "nouveau") {
    if (!canCreatePlan(me)) notFound();
    return <Editor key="nouveau" plan={null} editable deletable={false} />;
  }
  const p = await get<OpPlan>("op-plan", id);
  if (!p || !canSeePlan(me, p)) notFound();
  const dir = await directory();
  return (
    <Editor
      key={p.id}
      plan={p}
      editable={canEditPlan(me, p)}
      deletable={canDeletePlan(me, p)}
      author={dir.agentName(p.createdBy)}
      editor={dir.agentName(p.updatedBy)}
    />
  );
}
