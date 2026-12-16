"use client";

import { useActionState, useEffect, useRef } from "react";
import { Pencil, Plus } from "lucide-react";
import { FormMessage } from "@/components/form";
import { Modal, ModalActions } from "@/components/Modal";
import { DRUG_CATEGORIES, type MetroDrug } from "@/lib/data/types";
import { saveDrug, type GroupState } from "./actions";
import { area, field, lbl } from "./GroupForms";

function Fields({ drug, groups, close }: { drug?: MetroDrug; groups: { id: string; name: string }[]; close: () => void }) {
  const [state, action] = useActionState<GroupState, FormData>(saveDrug, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      if (!drug) ref.current?.reset();
      close();
    }
  }, [state, close, drug]);
  return (
    <form ref={ref} action={action} className="space-y-4">
      {drug && <input type="hidden" name="id" value={drug.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className={lbl}>Nom *</span>
          <input name="name" required defaultValue={drug?.name} placeholder="Nom de la drogue" className={field} />
        </label>
        <label>
          <span className={lbl}>Groupe revendeur</span>
          <input name="seller" defaultValue={drug?.seller} placeholder="Nom du groupe chargé de la revente" className={field} />
        </label>
        <label>
          <span className={lbl}>Catégorie</span>
          <select key={drug?.category ?? ""} name="category" defaultValue={drug?.category ?? ""} className={field}>
            <option value="">— Aucune —</option>
            {DRUG_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>
          <span className={lbl}>Groupuscule</span>
          <select key={drug?.groupId ?? ""} name="group" defaultValue={drug?.groupId ?? ""} className={field}>
            <option value="">— Inconnu —</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </label>
      </div>
      <label className="block">
        <span className={lbl}>Territoire</span>
        <input name="territory" defaultValue={drug?.territory} placeholder="Zone de distribution..." className={field} />
      </label>
      <label className="block">
        <span className={lbl}>Description</span>
        <textarea name="description" defaultValue={drug?.description} placeholder="Description..." className={area} />
      </label>
      <label className="block">
        <span className={lbl}>Notes</span>
        <textarea name="notes" defaultValue={drug?.notes} placeholder="Notes internes..." className={area} />
      </label>
      <FormMessage state={state} />
      <ModalActions onCancel={close}>
        <button type="submit" className="btn btn-primary">{drug ? "Enregistrer" : "Créer"}</button>
      </ModalActions>
    </form>
  );
}

export function DrugForm({ drug, groups }: { drug?: MetroDrug; groups: { id: string; name: string }[] }) {
  return drug ? (
    <Modal title="Modifier la drogue" width={600} triggerLabel={`Modifier ${drug.name}`} triggerClass="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text" trigger={<Pencil aria-hidden className="size-4" />}>
      {(close) => <Fields drug={drug} groups={groups} close={close} />}
    </Modal>
  ) : (
    <Modal title="Nouvelle drogue" width={600} trigger={<><Plus aria-hidden className="size-4" /> Nouvelle drogue</>}>
      {(close) => <Fields groups={groups} close={close} />}
    </Modal>
  );
}
