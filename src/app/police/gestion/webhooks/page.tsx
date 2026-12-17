import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate } from "@/components/Gate";
import { PageHeader } from "@/components/ui";
import { get } from "@/lib/store";
import { formatDateTime } from "@/lib/data";
import { DEFAULT_AUTHOR, DEFAULT_COLORS, DEFAULT_FOOTER, entriesOf, HOOKS, SAMPLE, type Webhooks } from "@/lib/webhooks";
import { HookRow, type HookView } from "./HookRow";

export const metadata: Metadata = { title: "Webhooks Discord" };

const DESC: Record<string, string> = { incident: "Infos épinglées", complaint: "Résumé", deposition: "Résumé", summons: "Motif" };

async function Hooks() {
  const cfg = await get<Webhooks>("service", "webhooks");
  const views: (HookView & { group: string })[] = HOOKS.map((h) => ({
    id: h.id,
    group: h.group,
    label: h.label,
    hint: h.hint,
    fields: [...h.fields],
    title: h.title,
    color: DEFAULT_COLORS[h.id],
    footer: DEFAULT_FOOTER,
    author: DEFAULT_AUTHOR,
    descName: DESC[h.id],
    sample: SAMPLE[h.id],
    format: cfg?.formats?.[h.id] ?? {},
    // Les adresses restent sur le serveur : elles permettent d'écrire dans le salon
    entries: entriesOf(cfg, h.id).map((e) => ({ name: e.name, addedAt: e.addedAt, addedBy: e.addedBy })),
  }));
  const groups = [...new Set(views.map((v) => v.group))];
  return (
    <>
      <PageHeader
        title="Webhooks Discord"
        description="Chaque document peut partir tout seul dans un ou plusieurs salons Discord, avec un lien vers le MDT. Sans webhook, rien n'est envoyé."
      />
      <div className="max-w-[980px] space-y-5">
        {groups.map((g) => (
          <section key={g} className="card" aria-labelledby={`g-${g}`}>
            <h2 id={`g-${g}`} className="border-b border-line px-5 py-3 text-[12px] font-semibold tracking-wide text-text-3 uppercase">{g}</h2>
            <ul className="divide-y divide-line">
              {views.filter((v) => v.group === g).map((v) => <HookRow key={v.id} h={v} />)}
            </ul>
          </section>
        ))}
        {cfg?.updatedAt && <p className="text-[12.5px] text-text-3">Modifié le {formatDateTime(cfg.updatedAt)} par {cfg.updatedBy}.</p>}
      </div>
    </>
  );
}

export default function WebhooksPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">
        <Hooks />
      </Gate>
    </Suspense>
  );
}
