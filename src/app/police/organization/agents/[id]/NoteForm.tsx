"use client";

import { useActionState, useEffect, useRef } from "react";
import { FormMessage, SubmitButton, Textarea } from "@/components/form";
import { addAgentNote, type NoteState } from "./notes";

export function NoteForm({ agent }: { agent: string }) {
  const [state, action] = useActionState<NoteState, FormData>(addAgentNote, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-3 border-t border-line p-5">
      <input type="hidden" name="agent" value={agent} />
      <Textarea label="Nouvelle note" name="text" required className="min-h-20" placeholder="Visible seulement par le Command staff." />
      <div className="flex items-center justify-between gap-3">
        <FormMessage state={state} />
        <SubmitButton>Ajouter</SubmitButton>
      </div>
    </form>
  );
}
