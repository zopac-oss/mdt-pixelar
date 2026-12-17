"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import { EntryFormBody, type FieldSpec } from "./EntryForm";
import { deleteEntry, type RegisterKind } from "./actions";

/** Modifier ou supprimer une ligne d'un registre (véhicules, armes). */
export function RowActions({ kind, id, title, fields, values, citizens, canDelete, label }: { kind: RegisterKind; id: string; title: string; fields: FieldSpec[]; values: Record<string, string>; citizens: { id: string; name: string }[]; canDelete: boolean; label: string }) {
  return (
    <span className="flex items-center justify-end gap-1">
      <Modal title={title} width={720} triggerClass="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text" trigger={<Pencil aria-label={`Modifier ${label}`} className="size-4" />}>
        {(close) => <EntryFormBody kind={kind} title="" fields={fields} values={{ ...values, id }} citizens={citizens} onClose={close} onDone={close} wide={false} />}
      </Modal>
      {canDelete && (
        <form action={deleteEntry} onSubmit={(e) => !confirm(`Supprimer ${label} du registre ? Une copie reste dans le journal.`) && e.preventDefault()}>
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="id" value={id} />
          <button type="submit" aria-label={`Supprimer ${label}`} title="Supprimer" className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-danger-soft hover:text-danger">
            <Trash2 aria-hidden className="size-4" />
          </button>
        </form>
      )}
    </span>
  );
}
