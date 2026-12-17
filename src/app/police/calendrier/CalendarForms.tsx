"use client";

import { useActionState, useTransition } from "react";
import { GraduationCap, Trash2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import { FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { deleteTraining, saveTraining, type CalState } from "./actions";

export function TrainingModal({ trainings, trainers }: { trainings: string[]; trainers: { value: string; label: string }[] }) {
  return (
    <Modal trigger={<><GraduationCap aria-hidden className="size-4" />Nouvelle formation</>} triggerClass="btn btn-ghost" title="Nouvelle formation" width={560}>
      {(close) => <TrainingForm trainings={trainings} trainers={trainers} onDone={close} />}
    </Modal>
  );
}

function TrainingForm({ trainings, trainers, onDone }: { trainings: string[]; trainers: { value: string; label: string }[]; onDone: () => void }) {
  const [state, run] = useActionState<CalState, FormData>(async (s, f) => {
    const r = await saveTraining(s, f);
    if (r.ok) onDone();
    return r;
  }, {});
  return (
    <form action={run} className="space-y-3">
      <Select label="Formation" name="training" required options={trainings} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Date et heure" name="at" type="datetime-local" required />
        <Input label="Lieu" name="place" required defaultValue="Commissariat de Mission Row" />
      </div>
      <Select label="Formateur" name="trainer" options={trainers} allowEmpty placeholder="Pas encore choisi" hint="Membres de la Police Academy" />
      <Textarea label="Précisions" name="note" placeholder="Ex. ouverte aux Officers I et II" className="min-h-16" />
      <FormMessage state={state} />
      <SubmitButton>Ajouter la formation</SubmitButton>
    </form>
  );
}

export function DeleteTrainingButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label="Supprimer la formation"
      disabled={pending}
      onClick={() => confirm("Supprimer cette formation ?") && start(() => deleteTraining(id))}
      className="grid size-8 place-items-center rounded-md text-text-3 transition-colors duration-150 hover:bg-danger-soft hover:text-danger disabled:opacity-60"
    >
      <Trash2 aria-hidden className="size-4" />
    </button>
  );
}
