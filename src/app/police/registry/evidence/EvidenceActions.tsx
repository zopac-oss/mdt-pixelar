"use client";

import { useActionState, useEffect, useState } from "react";
import { Archive, Ban, History, Pencil } from "lucide-react";
import { FormMessage } from "@/components/form";
import { Modal, ModalActions } from "@/components/Modal";
import { Reveal } from "@/components/Reveal";
import { area, field, lbl } from "@/app/police/enquete/GroupForms";
import { closeEvidence, editEvidence, type EvidenceState } from "./actions";

type Props = {
  id: string;
  title: string;
  note?: string;
  status: string;
  mine: boolean;
  locked: boolean;
  until: string;
  trail: { label: string; who: string; when: string; reason?: string }[];
};

const icon = "grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text";

function Done({ state, close }: { state: EvidenceState; close: () => void }) {
  useEffect(() => {
    if (state.ok) close();
  }, [state, close]);
  return <FormMessage state={state} />;
}

function EditForm({ p, close }: { p: Props; close: () => void }) {
  const [state, action] = useActionState<EvidenceState, FormData>(editEvidence, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={p.id} />
      <label className="block">
        <span className={lbl}>Titre</span>
        <input name="title" required defaultValue={p.title} className={field} />
      </label>
      <label className="block">
        <span className={lbl}>Note</span>
        <textarea name="note" defaultValue={p.note} className={area} />
      </label>
      <p className="text-[12.5px] text-text-3">Modifiable jusqu&apos;au {p.until}.</p>
      <Done state={state} close={close} />
      <ModalActions onCancel={close}>
        <button type="submit" className="btn btn-primary">Enregistrer</button>
      </ModalActions>
    </form>
  );
}

function CloseForm({ p, close }: { p: Props; close: () => void }) {
  const [state, action] = useActionState<EvidenceState, FormData>(closeEvidence, {});
  const [kind, setKind] = useState<"archive" | "invalidate">("archive");
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={p.id} />
      <input type="hidden" name="action" value={kind} />
      <div className="grid grid-cols-2 gap-2">
        {(["archive", "invalidate"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className="flex h-10 items-center justify-center gap-2 rounded-md border border-line text-[13.5px] text-text-2 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-text">
            {k === "archive" ? <Archive aria-hidden className="size-4" /> : <Ban aria-hidden className="size-4" />}
            {k === "archive" ? "Archiver" : "Invalider"}
          </button>
        ))}
      </div>
      {kind === "invalidate" && (
        <label className="block">
          <span className={lbl}>Motif de l&apos;invalidation *</span>
          <textarea name="reason" required placeholder="Ex. photo sans rapport avec l'affaire" className={area} />
        </label>
      )}
      <Done state={state} close={close} />
      <ModalActions onCancel={close}>
        <button type="submit" className="btn btn-primary">{kind === "archive" ? "Archiver" : "Invalider"}</button>
      </ModalActions>
    </form>
  );
}

/** Suivi d'une preuve, modification (24 h, auteur) puis archivage ou invalidation. */
export function EvidenceActions(p: Props) {
  return (
    <div className="relative z-[1] flex flex-wrap items-center justify-end gap-1">
      {/* Le suivi se déplie sous les boutons, dans la page : pas de fenêtre pop-up */}
      <Reveal label="Suivi de la preuve" triggerClass={icon} trigger={<History aria-hidden className="size-4" />} className="order-last basis-full rounded-lg border border-line bg-raised px-3 py-2.5 text-left">
        <ol className="space-y-3">
          {p.trail.map((t, i) => (
            <li key={i} className="text-[13.5px]">
              <span className="font-medium">{t.label}</span> <span className="text-text-2">par {t.who}</span>
              <span className="block text-[12px] text-text-3">{t.when}</span>
              {t.reason && <span className="mt-1 block text-[12.5px] text-text-2">Motif : {t.reason}</span>}
            </li>
          ))}
        </ol>
      </Reveal>
      {p.mine && !p.locked && (
        <Modal title="Modifier la preuve" triggerLabel="Modifier la preuve" triggerClass={icon} trigger={<Pencil aria-hidden className="size-4" />}>
          {(close) => <EditForm p={p} close={close} />}
        </Modal>
      )}
      {p.locked && p.status === "Valide" && (
        <Modal title="Archiver ou invalider" subtitle={p.title} triggerLabel="Archiver ou invalider" triggerClass="btn btn-ghost h-8 px-3 text-[12.5px]" trigger="Clore">
          {(close) => <CloseForm p={p} close={close} />}
        </Modal>
      )}
    </div>
  );
}
