"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { Panel } from "@/components/ui";
import { saveDivisions, saveTrainings } from "./actions";

function Box({ name, value, checked }: { name: string; value: string; checked: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-md border border-line bg-raised px-3 py-2 text-[13.5px] transition-colors duration-150 select-none hover:border-line-strong has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
      <input type="checkbox" name={name} value={value} defaultChecked={checked} className="size-4 accent-[var(--accent)]" />
      {value}
    </label>
  );
}

/** Police Academy : cocher les formations validées d'un agent. */
export function TrainingsForm({ username, all, current }: { username: string; all: string[]; current: string[] }) {
  const [state, action] = useActionState(saveTrainings, {});
  return (
    <Panel title="Valider des formations">
      <form action={action} className="px-5 pb-5">
        <input type="hidden" name="username" value={username} />
        <p className="mb-3 text-[12.5px] text-text-3">Réservé à la Police Academy. Chaque changement apparaît dans le parcours de l&apos;agent.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {all.map((t) => (
            <Box key={t} name="trainings" value={t} checked={current.includes(t)} />
          ))}
        </div>
        <div className="mt-3 empty:hidden"><FormMessage state={state} /></div>
        <SubmitButton className="mt-3">Enregistrer les formations</SubmitButton>
      </form>
    </Panel>
  );
}

/** Commanding Officer : ajouter ou retirer l'agent des divisions qu'il commande. */
export function DivisionsForm({ username, mine, current, roles = [], currentRoles = [] }: { username: string; mine: string[]; current: string[]; /** Rôles que ces divisions donnent (pôles de la Metropolitan Division, rôles DOJ Division). */ roles?: string[]; currentRoles?: string[] }) {
  const [state, action] = useActionState(saveDivisions, {});
  return (
    <Panel title="Ma division">
      <form action={action} className="px-5 pb-5">
        <input type="hidden" name="username" value={username} />
        <p className="mb-3 text-[12.5px] text-text-3">En tant que Commanding Officer, vous ajoutez ou retirez cet agent de votre division.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {mine.map((d) => (
            <Box key={d} name="divisions" value={d} checked={current.includes(d)} />
          ))}
        </div>
        {roles.length > 0 && (
          <>
            <p className="mt-4 mb-2 text-[12.5px] text-text-3">Rôles dans la division (l&apos;agent doit en faire partie) :</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {roles.map((r) => <Box key={r} name="roles" value={r} checked={currentRoles.includes(r)} />)}
            </div>
          </>
        )}
        <div className="mt-3 empty:hidden"><FormMessage state={state} /></div>
        <SubmitButton className="mt-3">Enregistrer</SubmitButton>
      </form>
    </Panel>
  );
}
