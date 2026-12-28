import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate } from "@/components/Gate";
import { PageHeader } from "@/components/ui";
import { get } from "@/lib/store";
import { formatDateTime } from "@/lib/data";
import { DEFAULT_AUTHOR, DEFAULT_FOOTER, defaultColor, docsOf, entriesOf, HOOKS, sampleOf, type Webhooks } from "@/lib/webhooks";
import { isLog, LOGS } from "@/lib/log-hooks";
import { HookRow, type HookView } from "./HookRow";

export const metadata: Metadata = { title: "Webhooks Discord" };

const DESC: Record<string, string> = { incident: "Infos épinglées", complaint: "Résumé", deposition: "Résumé", summons: "Motif" };

async function Hooks() {
  const cfg = await get<Webhooks>("service", "webhooks");
  const viewOf = (h: (typeof HOOKS)[number]): HookView => ({
    id: h.id,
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
    entries: entriesOf(cfg, h.id).map((e, index) => ({ hook: h.id, index, only: isLog(h.id) ? undefined : h.label, name: e.name, addedAt: e.addedAt, addedBy: e.addedBy })),
    docs: [],
  });
  const views = LOGS.map((l) => {
    const docs = docsOf(l.id).map((d) => viewOf(d));
    const log = viewOf(l);
    return { ...log, docs, entries: [...log.entries, ...docs.flatMap((d) => d.entries)] };
  });
  return (
    <>
      <PageHeader
        title="Webhooks Discord"
        description="Un message Discord à chaque action, avec l'agent et un lien vers le MDT. Pour tout recevoir au même endroit, reliez seulement « Tous les logs » ; pour trier par salon, reliez les catégories."
      />
      <section className="card" aria-labelledby="logs">
        <h2 id="logs" className="border-b border-line px-5 py-3 text-[12px] font-semibold tracking-wide text-text-3 uppercase">Logs MDT</h2>
        <ul className="divide-y divide-line">
          {views.map((v) => <HookRow key={v.id} h={v} />)}
        </ul>
      </section>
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
