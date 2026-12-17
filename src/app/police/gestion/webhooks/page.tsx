import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate } from "@/components/Gate";
import { PageHeader } from "@/components/ui";
import { get } from "@/lib/store";
import { formatDateTime } from "@/lib/data";
import { HOOKS, type Webhooks } from "@/lib/webhooks";
import { WebhookForm } from "./WebhookForm";

export const metadata: Metadata = { title: "Webhooks Discord" };

async function Hooks() {
  const cfg = await get<Webhooks>("service", "webhooks");
  return (
    <>
      <PageHeader
        title="Webhooks Discord"
        description="Chaque document peut partir tout seul dans un salon Discord, avec un lien vers le MDT. Laissez vide pour ne rien envoyer."
      />
      <div className="max-w-[860px] space-y-4">
        <div className="card px-5 py-4 text-[13px] leading-relaxed text-text-2">
          Dans Discord : Paramètres du salon › Intégrations › Webhooks › Nouveau webhook, puis « Copier l&apos;URL du webhook » et collez-la ici.
          Les adresses restent masquées : elles permettent d&apos;écrire dans le salon.
        </div>
        <WebhookForm hooks={HOOKS.map((h) => ({ ...h, set: !!cfg?.urls[h.id] }))} />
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
