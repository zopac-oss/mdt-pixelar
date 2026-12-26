import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate } from "@/components/Gate";
import { Tabs } from "@/components/Tabs";
import { PageHeader } from "@/components/ui";
import { get } from "@/lib/store";
import { formatDateTime } from "@/lib/data";
import { DEFAULT_AUTHOR, DEFAULT_FOOTER, defaultColor, entriesOf, HOOKS, sampleOf, type Webhooks } from "@/lib/webhooks";
import { isLog } from "@/lib/log-hooks";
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
    color: defaultColor(h.id),
    footer: DEFAULT_FOOTER,
    author: DEFAULT_AUTHOR,
    descName: DESC[h.id],
    sample: sampleOf(h.id),
    format: cfg?.formats?.[h.id] ?? {},
    // Les adresses restent sur le serveur : elles permettent d'écrire dans le salon
    entries: entriesOf(cfg, h.id).map((e) => ({ name: e.name, addedAt: e.addedAt, addedBy: e.addedBy })),
  }));
  const sections = (shown: typeof views) => (
    <div className="space-y-5">
      {[...new Set(shown.map((v) => v.group))].map((g) => (
        <section key={g} className="card" aria-labelledby={`g-${g}`}>
          <h2 id={`g-${g}`} className="border-b border-line px-5 py-3 text-[12px] font-semibold tracking-wide text-text-3 uppercase">{g}</h2>
          <ul className="divide-y divide-line">
            {shown.filter((v) => v.group === g).map((v) => <HookRow key={v.id} h={v} />)}
          </ul>
        </section>
      ))}
    </div>
  );
  return (
    <>
      <PageHeader
        title="Webhooks Discord"
        description="Documents et logs partent tout seuls dans un ou plusieurs salons Discord, avec un lien vers le MDT. Sans webhook, rien n'est envoyé."
      />
      <Tabs
        tabs={[
          { id: "documents", label: "Documents", content: sections(views.filter((v) => !isLog(v.id))) },
          {
            id: "logs",
            label: "Logs du MDT",
            content: (
              <>
                <p className="mb-4 max-w-[80ch] text-[13px] text-text-2">
                  Un message à chaque action, avec l&apos;agent et un lien vers la fiche. Pour tout recevoir au même endroit, reliez seulement « Tous les logs ». Pour trier par salon, reliez les catégories.
                </p>
                {sections(views.filter((v) => isLog(v.id)))}
              </>
            ),
          },
        ]}
      />
      {cfg?.updatedAt && <p className="mt-5 text-[12.5px] text-text-3">Modifié le {formatDateTime(cfg.updatedAt)} par {cfg.updatedBy}.</p>}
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
