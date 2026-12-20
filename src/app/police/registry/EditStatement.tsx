"use client";

import { useActionState } from "react";
import { Pencil } from "lucide-react";
import { Modal } from "@/components/Modal";
import { FormMessage, Select, SubmitButton } from "@/components/form";
import { updateStatement, type EntryState } from "./actions";
import { QaField } from "./QaField";

type Editable = { id: string; role?: string; summary: string; qa?: { q: string; a: string }[] };

/** Crayon d'un interrogatoire : son auteur (ou un gradé) reprend le rôle et la retranscription. */
export function EditStatement({ statement, title }: { statement: Editable; title: string }) {
  return (
    <Modal title={title} width={720} triggerLabel="Modifier l'interrogatoire" triggerClass="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text" trigger={<Pencil aria-hidden className="size-4" />}>
      {/* key : après l'enregistrement, le formulaire repart du texte enregistré */}
      {(close) => <EditBody key={`${statement.role}|${statement.summary}`} statement={statement} onClose={close} />}
    </Modal>
  );
}

function EditBody({ statement: s, onClose }: { statement: Editable; onClose: () => void }) {
  // Fermer dès la réponse : la fiche revient ensuite à jour et le formulaire repart de zéro (key)
  const [state, action] = useActionState<EntryState, FormData>(async (prev, form) => {
    const res = await updateStatement(s.id, prev, form);
    if (res.ok) onClose();
    return res;
  }, {});
  return (
    <form action={action}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Rôle" name="role" allowEmpty placeholder="—" defaultValue={s.role ?? ""} options={["Victime", "Témoin", "Suspect"]} />
        <QaField summary={s.summary} qa={s.qa} />
      </div>
      <div className="mt-4">
        <FormMessage state={state} />
      </div>
      <div className="mt-4 flex gap-2">
        <SubmitButton>Enregistrer</SubmitButton>
        <button type="button" onClick={onClose} className="btn btn-ghost h-10">Fermer</button>
      </div>
    </form>
  );
}
