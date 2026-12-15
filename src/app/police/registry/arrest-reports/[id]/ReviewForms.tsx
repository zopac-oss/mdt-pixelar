"use client";

import { useActionState } from "react";
import { FormMessage, Input, SubmitButton, Textarea } from "@/components/form";
import { judgeReport, refuseReport, type ReportState } from "../actions";

export function RefuseForm({ id }: { id: string }) {
  const [state, action] = useActionState<ReportState, FormData>(refuseReport, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <Textarea label="Motif du refus" name="reason" required placeholder="Ce qu'il faut corriger. L'auteur le verra sur son rapport." className="min-h-20" />
      <FormMessage state={state} />
      <SubmitButton className="btn-danger">Refuser le rapport</SubmitButton>
    </form>
  );
}

export function JudgeForm({ id, fine, minutes }: { id: string; fine: number; minutes: number }) {
  const [state, action] = useActionState<ReportState, FormData>(judgeReport, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Amende retenue ($)" name="fine" type="number" min={0} required defaultValue={fine} />
        <Input label="Peine retenue (min)" name="minutes" type="number" min={0} required defaultValue={minutes} />
      </div>
      <Textarea label="Note du jugement" name="note" placeholder="Facultatif : décision, circonstances…" className="min-h-20" />
      <FormMessage state={state} />
      <SubmitButton>Enregistrer le jugement</SubmitButton>
    </form>
  );
}
