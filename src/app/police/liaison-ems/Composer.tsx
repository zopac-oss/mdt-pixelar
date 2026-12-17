"use client";

import { useActionState, useEffect, useRef } from "react";
import { SendHorizontal } from "lucide-react";
import { FormMessage } from "@/components/form";
import { CitizenCombo } from "@/components/CitizenCombo";
import { addEntry, type EntryState } from "../registry/actions";

/** Zone d'écriture en bas du canal ; se vide après l'envoi. */
export function Composer({ citizens }: { citizens: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<EntryState, FormData>(addEntry.bind(null, "ems-message"), {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="border-t border-line p-4">
      <label className="sr-only" htmlFor="ems-message">Message</label>
      <textarea
        id="ems-message"
        name="message"
        required
        rows={2}
        placeholder="Écrire aux EMS : demande d'audition, transfert, état d'un patient…"
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
        className="w-full resize-none rounded-md border border-line bg-raised px-3 py-2.5 text-[13.5px] outline-none focus:border-accent"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <div className="w-64">
          <CitizenCombo label="Patient concerné" hideLabel name="citizen" citizens={citizens} placeholder="Patient lié (tapez un nom)…" />
        </div>
        <span className="text-[12px] text-text-3">Entrée pour envoyer, Maj + Entrée pour aller à la ligne.</span>
        <button type="submit" disabled={pending} className="btn btn-primary ml-auto">
          <SendHorizontal aria-hidden className="size-4" />
          Envoyer
        </button>
      </div>
      {state.error && <div className="mt-3"><FormMessage state={state} /></div>}
    </form>
  );
}
