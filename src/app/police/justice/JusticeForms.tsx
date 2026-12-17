"use client";

import { useActionState, useTransition } from "react";
import { CalendarPlus, Gavel, Pencil, Trash2, UserCheck, UserMinus } from "lucide-react";
import { Modal } from "@/components/Modal";
import { FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { DOJ_STATUSES } from "@/lib/data/types";
import { deleteHearing, judge, saveHearing, setDojStatus, setRequisition, takeCase, type JusticeState } from "./actions";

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

/** Procureur : peine demandée. */
export function RequisitionModal({ id, fine, minutes, note, subtitle }: Pen) {
  return (
    <Modal trigger={<><Pencil aria-hidden className="size-3.5" />Peines</>} triggerClass={`${small} bg-accent-soft text-accent-ink hover:bg-hover`} title="Peine demandée" subtitle={subtitle}>
      {(close) => <PenForm action={setRequisition} id={id} fine={fine} minutes={minutes} note={note} label="Enregistrer la peine" onDone={close} />}
    </Modal>
  );
}

/** Juge : jugement. */
export function JudgeModal({ id, fine, minutes, note, subtitle }: Pen) {
  return (
    <Modal trigger={<><Gavel aria-hidden className="size-3.5" />Juger</>} triggerClass={`${small} bg-accent-soft text-accent-ink hover:bg-hover`} title="Jugement" subtitle={subtitle}>
      {(close) => <PenForm action={judge} id={id} fine={fine} minutes={minutes} note={note} label="Enregistrer le jugement" onDone={close} />}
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
}: Omit<Pen, "subtitle"> & { action: (s: JusticeState, f: FormData) => Promise<JusticeState>; label: string; onDone: () => void }) {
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
      <Textarea label="Note" name="note" defaultValue={note} placeholder="Facultatif : circonstances, aveux, coopération…" className="min-h-20" />
      <FormMessage state={state} />
      <SubmitButton>{label}</SubmitButton>
    </form>
  );
}

/** Avocat : prendre ou rendre un dossier. */
export function TakeCaseButton({ id, take }: { id: string; take: boolean }) {
  const [pending, start] = useTransition();
  const Icon = take ? UserCheck : UserMinus;
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => takeCase(id, take))}
      className={`${small} ${take ? "bg-accent-soft text-accent-ink hover:bg-hover" : "text-text-2 hover:bg-hover hover:text-text"} disabled:opacity-60`}
    >
      <Icon aria-hidden className="size-3.5" />
      {take ? "Prendre le dossier" : "Rendre le dossier"}
    </button>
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
