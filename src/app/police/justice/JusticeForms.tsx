"use client";

import { useActionState, useTransition, type ReactNode } from "react";
import { CalendarPlus, Gavel, Timer, Trash2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import { FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { DOJ_STATUSES } from "@/lib/data/types";
import { deleteHearing, immediateAppearance, judge, saveHearing, setDojStatus, type JusticeState } from "./actions";

/** Statut du dossier, changé tout de suite. */
export function DojStatusSelect({ id, value }: { id: string; value: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Statut du dossier"
      defaultValue={value}
      disabled={pending}
      onChange={(e) => {
        const v = e.target.value;
        start(() => setDojStatus(id, v));
      }}
      className="h-8 w-full min-w-[168px] rounded-md border border-line-strong bg-raised px-2 text-[12.5px] font-medium text-text outline-none focus-visible:border-accent disabled:opacity-60"
    >
      {DOJ_STATUSES.map((s) => (
        <option key={s} value={s}>{s}</option>
      ))}
    </select>
  );
}

const small = "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium transition-colors duration-150";

type Pen = { id: string; fine: number; minutes: number; note?: string; subtitle: string };

/** Procureur désigné : comparution immédiate (seul cas où il fixe la peine). */
export function CiModal({ id, fine, minutes, subtitle }: Pen) {
  return (
    <Modal trigger={<><Timer aria-hidden className="size-3.5" />Comparution immédiate</>} triggerClass={`${small} bg-accent-soft text-accent-ink hover:bg-hover`} title="Comparution immédiate" subtitle={subtitle}>
      {(close) => (
        <PenForm action={immediateAppearance} id={id} fine={fine} minutes={minutes} label="Enregistrer la CI" onDone={close} noteLabel="Précisions">
          <label className="flex items-center gap-2 text-[13.5px]">
            <input type="checkbox" name="ci" required className="size-4 accent-[var(--accent)]" />
            Comparution immédiate faite
          </label>
          <p className="text-[12.5px] text-text-3">Hors comparution immédiate, seul le juge désigné fixe la peine.</p>
        </PenForm>
      )}
    </Modal>
  );
}

/** Juge désigné : peine, chefs d'inculpation et conclusion finale. */
export function JudgeModal({ id, fine, minutes, note, subtitle, charges, block }: Pen & { charges: string; /** Bouton large (fiche du rapport). */ block?: boolean }) {
  return (
    <Modal trigger={<><Gavel aria-hidden className="size-3.5" />Juger</>} triggerClass={block ? "btn btn-primary" : `${small} bg-accent-soft text-accent-ink hover:bg-hover`} title="Jugement" subtitle={subtitle} width={560}>
      {(close) => (
        <PenForm action={judge} id={id} fine={fine} minutes={minutes} note={note} label="Enregistrer le jugement" onDone={close} noteLabel="Conclusion finale" noteRequired>
          <Textarea
            label="Chefs d'inculpation retenus"
            name="charges"
            defaultValue={charges}
            hint="Un code par ligne, suivi de x2, x3… s'il y a plusieurs faits. Les codes sont ceux du code pénal."
            className="min-h-24 font-mono text-[12.5px]"
          />
        </PenForm>
      )}
    </Modal>
  );
}

function PenForm({
  action,
  id,
  fine,
  minutes,
  note,
  label,
  onDone,
  children,
  noteLabel = "Note",
  noteRequired,
}: Omit<Pen, "subtitle"> & { action: (s: JusticeState, f: FormData) => Promise<JusticeState>; label: string; onDone: () => void; children?: ReactNode; noteLabel?: string; noteRequired?: boolean }) {
  const [state, run] = useActionState<JusticeState, FormData>(async (s, f) => {
    const r = await action(s, f);
    if (r.ok) onDone();
    return r;
  }, {});
  return (
    <form action={run} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Amende ($)" name="fine" type="number" min={0} required defaultValue={fine} />
        <Input label="Peine (min)" name="minutes" type="number" min={0} required defaultValue={minutes} />
      </div>
      {children}
      <Textarea label={noteLabel} name="note" defaultValue={note} required={noteRequired} placeholder={noteRequired ? "Décision du tribunal, motifs, peine prononcée…" : "Facultatif : circonstances, aveux, coopération…"} className="min-h-20" />
      <FormMessage state={state} />
      <SubmitButton>{label}</SubmitButton>
    </form>
  );
}

/** Nouvelle audience (accueil de la Division DOJ). */
export function HearingModal({ reports }: { reports: { value: string; label: string }[] }) {
  return (
    <Modal trigger={<><CalendarPlus aria-hidden className="size-4" />Nouvelle audience</>} title="Nouvelle audience" width={560}>
      {(close) => <HearingForm reports={reports} onDone={close} />}
    </Modal>
  );
}

function HearingForm({ reports, onDone }: { reports: { value: string; label: string }[]; onDone: () => void }) {
  const [state, run] = useActionState<JusticeState, FormData>(async (s, f) => {
    const r = await saveHearing(s, f);
    if (r.ok) onDone();
    return r;
  }, {});
  return (
    <form action={run} className="space-y-3">
      <Input label="Titre" name="title" required placeholder="Ex. Audience de Kendrick Jackson" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Date et heure" name="at" type="datetime-local" required />
        <Input label="Lieu" name="place" required defaultValue="Palais de justice" />
      </div>
      <Select label="Rapport lié" name="reportId" options={reports} allowEmpty placeholder="Aucun" />
      <Textarea label="Précisions" name="note" className="min-h-16" />
      <FormMessage state={state} />
      <SubmitButton>Ajouter l&apos;audience</SubmitButton>
    </form>
  );
}

export function DeleteHearingButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label="Supprimer l'audience"
      disabled={pending}
      onClick={() => confirm("Supprimer cette audience ?") && start(() => deleteHearing(id))}
      className="grid size-8 place-items-center rounded-md text-text-3 transition-colors duration-150 hover:bg-danger-soft hover:text-danger disabled:opacity-60"
    >
      <Trash2 aria-hidden className="size-4" />
    </button>
  );
}
