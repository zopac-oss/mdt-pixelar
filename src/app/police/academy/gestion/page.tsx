import type { Metadata } from "next";
import { Settings2 } from "lucide-react";
import { get } from "@/lib/store";
import { commands, requireMe } from "@/lib/me";
import { ActionForm } from "@/components/ActionForm";
import { Input } from "@/components/form";
import { PaGate } from "../PaGate";
import { setPaSheet } from "./actions";
import { DEFAULT_SHEET, editorUrl, type PaSheet } from "./sheet";

export const metadata: Metadata = { title: "Gestion Police Academy" };

export default function Page() {
  return (
    <PaGate>
      <GestionPage />
    </PaGate>
  );
}

/** Le Google Sheet de gestion, ouvert dans la page : on lit et modifie les cellules sans quitter le MDT. */
async function GestionPage() {
  const me = await requireMe();
  const lead = commands(me, "Police Academy");
  const url = (await get<PaSheet>("pa-settings", "sheet"))?.url || DEFAULT_SHEET;
  return (
    <div data-wide-page className="flex h-[calc(100dvh-var(--topbar-h)-24px)] min-h-[480px] flex-col gap-3">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-[min(100%,20rem)] flex-1">
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Gestion Police Academy</h1>
          <p className="text-[13px] text-text-3">Le tableur de gestion, modifiable ici. Chaque changement est enregistré tout de suite dans le Google Sheet.
            {" "}Il ne s&apos;affiche pas ? Le tableur doit être partagé en « Tous les utilisateurs disposant du lien : Éditeur ».
          </p>
        </div>
        {lead && (
          <details className="group relative">
            <summary className="btn btn-ghost h-10 cursor-pointer list-none">
              <Settings2 aria-hidden className="size-4" />
              Changer de tableur
            </summary>
            <div className="card absolute right-0 z-20 mt-2 w-[min(460px,calc(100vw-32px))] max-sm:right-auto max-sm:left-0 p-4 shadow-xl">
              <ActionForm action={setPaSheet} submit="Enregistrer">
                <Input label="Lien du Google Sheet" name="url" required defaultValue={url} placeholder="https://docs.google.com/spreadsheets/d/…" hint="Partagé en « Tous les utilisateurs disposant du lien : Éditeur » pour que chacun puisse le modifier depuis le MDT." />
              </ActionForm>
            </div>
          </details>
        )}
      </div>
      <iframe
        key={url}
        src={editorUrl(url)}
        title="Tableur de gestion Police Academy"
        className="min-h-0 w-full flex-1 rounded-[var(--radius-lg)] border border-line-strong bg-white"
        allow="clipboard-read; clipboard-write; fullscreen"
        allowFullScreen
      />
    </div>
  );
}
