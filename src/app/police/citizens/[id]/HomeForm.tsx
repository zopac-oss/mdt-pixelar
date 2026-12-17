"use client";

import { useActionState, useEffect, useRef } from "react";
import { FormMessage, Input, Select, SubmitButton } from "@/components/form";
import { addHome, type CitizenState } from "../actions";

/** Ajouter un lieu d'habitation (location ou achat). */
export function HomeForm({ citizen }: { citizen: string }) {
  const [state, action] = useActionState<CitizenState, FormData>(addHome, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state.error) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-3 border-t border-line p-5">
      <input type="hidden" name="citizen" value={citizen} />
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[200px] flex-1">
          <Input label="Adresse" name="address" required placeholder="Ex. 12 Grove Street" />
        </div>
        <div className="w-36">
          <Select label="Type" name="kind" required options={["Location", "Achat"]} defaultValue="Location" />
        </div>
        <SubmitButton>Ajouter</SubmitButton>
      </div>
      {state.error && <FormMessage state={state} />}
    </form>
  );
}
