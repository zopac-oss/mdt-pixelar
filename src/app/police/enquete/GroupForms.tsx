"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { GROUP_STATUS, GROUP_TYPES, type GroupRecord } from "@/lib/data/types";
import { addMember, saveGroup, type GroupState } from "./actions";
import { GROUP_COLORS } from "./colors";

function useReset(state: GroupState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return ref;
}

/** Créer une fiche, ou modifier une fiche existante. */
export function GroupForm({ group, zones }: { group?: GroupRecord; zones: string[] }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<GroupState, FormData>(saveGroup, {});
  // Après un enregistrement réussi, on referme le formulaire.
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state.ok) setOpen(false);
  }

  if (!open)
    return group ? (
      <button type="button" onClick={() => setOpen(true)} className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text" aria-label={`Modifier ${group.name}`} title="Modifier">
        <Pencil aria-hidden className="size-4" />
      </button>
    ) : (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary">
        <Plus aria-hidden className="size-4" />
        Nouveau groupuscule
      </button>
    );

  return (
    <form action={action} className={group ? "w-full space-y-4 border-t border-line p-5" : "mb-6 w-full space-y-4 rounded-[var(--radius-lg)] border border-line bg-panel p-5"}>
      {group && <input type="hidden" name="id" value={group.id} />}
      {!group && <h2 className="text-[14.5px] font-semibold">Nouveau groupuscule</h2>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Input label="Nom" name="name" required defaultValue={group?.name} autoFocus />
        <Select label="Type" name="type" required defaultValue={group?.type ?? ""} options={[...GROUP_TYPES]} />
        <Select label="Statut" name="status" required defaultValue={group?.status ?? "Actif"} options={[...GROUP_STATUS]} />
        <Input label="Alias (aka)" name="aka" defaultValue={group?.aka} placeholder="Ex. BBK" />
        <Select label="Quartier principal" name="zone" allowEmpty placeholder="Aucun" defaultValue={group?.zone ?? ""} options={zones} />
      </div>
      <Textarea label="Description" name="description" defaultValue={group?.description} placeholder="Ex. Cartel de type hispanique orienté mercenaire." />
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-medium text-text-2">Couleur sur la carte</legend>
        <div className="flex flex-wrap gap-2">
          {GROUP_COLORS.map((c, i) => (
            <label key={c} className="cursor-pointer">
              <input type="radio" name="color" value={c} defaultChecked={group ? group.color === c : i === 0} className="peer sr-only" />
              <span className="block size-7 rounded-full border-2 border-transparent ring-offset-2 ring-offset-panel peer-checked:ring-2 peer-checked:ring-text peer-focus-visible:ring-2 peer-focus-visible:ring-accent" style={{ background: c }} />
              <span className="sr-only">Couleur {i + 1}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <FormMessage state={state} />
      <div className="flex gap-2">
        <SubmitButton>{group ? "Enregistrer" : "Créer la fiche"}</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost h-10">Annuler</button>
      </div>
    </form>
  );
}

export function MemberForm({ group, citizens }: { group: string; citizens: { id: string; name: string }[] }) {
  const [state, action] = useActionState<GroupState, FormData>(addMember, {});
  const ref = useReset(state);
  return (
    <form ref={ref} action={action} className="mt-3 flex flex-wrap items-end gap-2">
      <input type="hidden" name="group" value={group} />
      <label className="min-w-40 flex-1 space-y-1.5">
        <span className="block text-[12.5px] text-text-3">Ajouter un membre</span>
        <select name="citizen" required defaultValue="" className="h-9 w-full rounded-md border border-line bg-raised px-2.5 text-[13px] outline-none focus:border-accent">
          <option value="" disabled>{citizens.length ? "Citoyen…" : "Aucun citoyen à ajouter"}</option>
          {citizens.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>
      <input name="rank" placeholder="Rang (ex. Chef)" aria-label="Rang" className="h-9 w-32 rounded-md border border-line bg-raised px-2.5 text-[13px] outline-none placeholder:text-text-3 focus:border-accent" />
      <button type="submit" className="btn btn-ghost h-9">Ajouter</button>
      {state.error && <p className="w-full text-[12.5px] text-danger">{state.error}</p>}
    </form>
  );
}
