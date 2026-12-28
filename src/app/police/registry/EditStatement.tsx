"use client";

import { useActionState } from "react";
import { Pencil } from "lucide-react";
import { Modal } from "@/components/Modal";
import { FormMessage, Select, SubmitButton } from "@/components/form";
import { RichEditor } from "@/components/RichEditor";
import { updateStatement, type EntryState } from "./actions";
import { QaField } from "./QaField";

type Editable = {
  id: string;
  kind?: "Plainte" | "Déposition" | "Interrogatoire";
  role?: string;
  summary: string;
  qa?: { q: string; a: string }[];
};

/** Crayon d'une déclaration : son auteur (ou un gradé) reprend le rôle et le contenu. */
export function EditStatement({ statement, title }: { statement: Editable; title: string }) {
  return (
    <Modal
      title={title}
      width={720}
      triggerLabel="Modifier"
      triggerClass="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text"
      trigger={<Pencil aria-hidden className="size-4" />}
    >
      {/* key : après l'enregistrement, le formulaire repart du texte enregistré */}
      {(close) => <EditBody key={`${statement.role}|${statement.summary}`} statement={statement} onClose={close} />}
    </Modal>
  );
}

function EditBody({ statement: s, onClose }: { statement: Editable; onClose: () => void }) {
  const isInterrogation = s.kind === "Interrogatoire" || !!s.qa;
  const showRole = s.kind !== "Plainte";

  // Fermer dès la réponse : la fiche revient ensuite à jour et le formulaire repart de zéro (key)
  const [state, action] = useActionState<EntryState, FormData>(async (prev, form) => {
    const res = await updateStatement(s.id, prev, form);
    if (res.ok) onClose();
    return res;
  }, {});

  return (
    <form action={action}>
      <div className="grid gap-4 sm:grid-cols-2">
        {showRole && (
          <Select label="Rôle" name="role" allowEmpty placeholder="—" defaultValue={s.role ?? ""} options={["Victime", "Témoin", "Suspect"]} />
        )}
        {isInterrogation ? (
          <QaField summary={s.summary} qa={s.qa} />
        ) : (
          <div className="col-span-full space-y-1.5">
            <span className="text-[13px] font-medium text-text">
              Résumé <span className="text-danger">*</span>
            </span>
            <RichEditor name="summary" initial={s.summary} minHeight={220} placeholder="Rédigez le récit complet…" />
          </div>
        )}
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