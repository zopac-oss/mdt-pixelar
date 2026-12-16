"use client";

import { useActionState, useEffect, useRef } from "react";
import { Pencil, Plus } from "lucide-react";
import { FormMessage } from "@/components/form";
import { Modal, ModalActions } from "@/components/Modal";
import { CitizenCombo } from "@/components/CitizenCombo";
import { GROUP_STATUS, GROUP_TYPES, type GroupRecord } from "@/lib/data/types";
import { addMember, saveGroup, type GroupState } from "./actions";

export const field = "h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent";
export const area = "min-h-24 w-full rounded-md border border-line bg-raised px-3 py-2.5 text-[13.5px] leading-relaxed outline-none placeholder:text-text-3 focus:border-accent";
export const lbl = "mb-1.5 block text-[12px] font-medium tracking-wide text-text-2 uppercase";

/** Ferme la fenêtre après un enregistrement réussi. */
function useCloseOnOk(state: GroupState, close: () => void, reset?: boolean) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      if (reset) ref.current?.reset();
      close();
    }
  }, [state, close, reset]);
  return ref;
}

function GroupFields({ group, close }: { group?: GroupRecord; close: () => void }) {
  const [state, action] = useActionState<GroupState, FormData>(saveGroup, {});
  const ref = useCloseOnOk(state, close, !group);
  return (
    <form ref={ref} action={action} className="space-y-4">
      {group && <input type="hidden" name="id" value={group.id} />}
      <div className="flex items-end gap-3">
        <label className="min-w-0 flex-1">
          <span className={lbl}>Nom *</span>
          <input name="name" required defaultValue={group?.name} placeholder="Nom du groupuscule" className={field} />
        </label>
        <label>
          <span className={lbl}>Couleur</span>
          <input type="color" name="color" defaultValue={group?.color ?? "#ef4444"} className="h-10 w-14 cursor-pointer rounded-md border border-line bg-raised p-1" />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className={lbl}>Type</span>
          <select key={group?.type ?? ""} name="type" defaultValue={group?.type ?? ""} className={field}>
            <option value="">— Aucun —</option>
            {GROUP_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>
          <span className={lbl}>Statut</span>
          <select key={group?.status ?? ""} name="status" defaultValue={group?.status ?? "Actif"} className={field}>
            {GROUP_STATUS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <label className="block">
        <span className={lbl}>Alias (séparés par des virgules)</span>
        <input name="aka" defaultValue={group?.aka} placeholder="ex: Los Santos Familia, LSF" className={field} />
      </label>
      <label className="block">
        <span className={lbl}>Description</span>
        <textarea name="description" defaultValue={group?.description} placeholder="Description de l'organisation..." className={area} />
      </label>
      <FormMessage state={state} />
      <ModalActions onCancel={close}>
        <button type="submit" className="btn btn-primary">{group ? "Enregistrer" : "Créer"}</button>
      </ModalActions>
    </form>
  );
}

/** « Nouveau groupuscule » ou crayon de modification, dans une fenêtre. */
export function GroupForm({ group }: { group?: GroupRecord }) {
  return group ? (
    <Modal title="Modifier le groupuscule" triggerLabel={`Modifier ${group.name}`} triggerClass="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text" trigger={<Pencil aria-hidden className="size-4" />}>
      {(close) => <GroupFields group={group} close={close} />}
    </Modal>
  ) : (
    <Modal title="Nouveau groupuscule" trigger={<><Plus aria-hidden className="size-4" /> Nouveau groupuscule</>}>
      {(close) => <GroupFields close={close} />}
    </Modal>
  );
}

/** « Personnes impliquées » : on tape un nom, on choisit, la personne est ajoutée. */
export function MemberForm({ group, citizens }: { group: string; citizens: { id: string; name: string }[] }) {
  const [state, action] = useActionState<GroupState, FormData>(addMember, {});
  const form = useRef<HTMLFormElement>(null);
  const pick = useRef<HTMLInputElement>(null);
  return (
    <form ref={form} action={action}>
      <input type="hidden" name="group" value={group} />
      <input ref={pick} type="hidden" name="citizen" />
      <CitizenCombo
        label="Personnes impliquées"
        name="_"
        citizens={citizens}
        placeholder="Nom ou prénom"
        onPick={(c) => {
          if (pick.current) pick.current.value = c.id;
          form.current?.requestSubmit();
        }}
      />
      {state.error && <p className="mt-2 text-[12.5px] text-danger">{state.error}</p>}
    </form>
  );
}
