"use client";

import { useActionState } from "react";
import { FormMessage, Input, SubmitButton } from "@/components/form";
import { Modal, ModalActions } from "@/components/Modal";
import { createCeremony, type CeremonyState } from "./actions";

/** Nouvelle fiche de cérémonie : nom et date, l'effectif est recopié tout seul. */
export function CreateForm() {
  const [state, action] = useActionState<CeremonyState, FormData>(createCeremony, {});
  return (
    <Modal title="Nouvelle cérémonie" subtitle="Tous les agents actifs du LSPD sont recensés, rangés par grade. La Supervisor team et le Command Staff ont chacun leur colonne." width={520} trigger="Nouvelle cérémonie">
      {(close) => (
        <form action={action} className="space-y-3">
          <Input label="Nom" name="title" required maxLength={120} placeholder="Ex. Cérémonie de fin d'année" />
          <Input label="Date de la cérémonie" name="date" type="datetime-local" />
          <FormMessage state={state} />
          <ModalActions onCancel={close}>
            <SubmitButton>Créer la fiche</SubmitButton>
          </ModalActions>
        </form>
      )}
    </Modal>
  );
}
