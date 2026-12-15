import type { Metadata } from "next";
import { plans } from "@/lib/data/demo";
import { Badge, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Plans opérationnels" };

export default function PlansPage() {
  return (
    <>
      <PageHeader title="Plans opérationnels" description="La marche à suivre pour les interventions majeures." />
      <ul className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {plans.map((p) => (
          <li key={p.id} className="rounded-[var(--radius-lg)] border border-line bg-panel">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <h2 className="text-[15px] font-semibold">{p.title}</h2>
              <Badge>{p.units}</Badge>
            </div>
            <ol className="space-y-3 px-5 py-4">
              {p.steps.map((s, i) => (
                <li key={i} className="flex gap-3 text-[13.5px] text-text-2">
                  <span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-raised text-[12px] font-semibold text-text">{i + 1}</span>
                  <span className="pt-0.5">{s}</span>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
    </>
  );
}
