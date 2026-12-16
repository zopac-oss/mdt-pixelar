import { Suspense } from "react";
import type { Metadata } from "next";
import { Download } from "lucide-react";
import { listBackups } from "@/lib/store";
import { formatDateTime } from "@/lib/data";
import { Gate } from "@/components/Gate";
import { Empty, PageHeader, Panel } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { backupNow } from "../journal/actions";

export const metadata: Metadata = { title: "Sauvegardes" };

const size = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(".", ",")} Mo` : `${Math.max(1, Math.round(n / 1000))} Ko`);
const day = (d: string) => d.split("-").reverse().join("/");

async function Backups() {
  const rows = await listBackups();
  return (
    <>
      <PageHeader
        title="Sauvegardes"
        description="Chaque nuit, toutes les fiches et les comptes sont copiés (sans les photos ni les mots de passe). Les 7 derniers jours sont gardés."
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title="Copies gardées">
          {rows.length ? (
            <ul className="divide-y divide-line">
              {rows.map((b) => (
                <li key={b.day} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{day(b.day)}</p>
                    <p className="text-[12.5px] text-text-3">
                      {b.records} fiches · {size(b.size)} · faite le {formatDateTime(b.createdAt)}
                    </p>
                  </div>
                  <a href={`/api/backup/${b.day}`} download={`mdt-sauvegarde-${b.day}.json`} className="btn btn-ghost h-9 px-3 text-[13px]">
                    <Download aria-hidden className="size-4" />
                    Télécharger
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Aucune sauvegarde pour l&apos;instant. La première se fera cette nuit, ou maintenant avec le bouton.</Empty>
          )}
        </Panel>
        <Panel title="Sauvegarder maintenant">
          <ActionForm action={backupNow} submit="Faire la sauvegarde du jour" className="p-5">
            <p className="text-[13px] text-text-2">Utile avant un grand changement. Elle remplace la copie du jour si elle existe déjà.</p>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}

export default function SauvegardesPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">
        <Backups />
      </Gate>
    </Suspense>
  );
}
