"use client";

import { Trash2 } from "lucide-react";
import { deleteEntry } from "../registry/actions";

/** Bouton de suppression d'un message du canal (une copie reste dans le journal). */
export function DeleteMessage({ id }: { id: string }) {
  return (
    <form action={deleteEntry} onSubmit={(e) => !confirm("Supprimer ce message ? Une copie reste dans le journal.") && e.preventDefault()} className="ml-auto">
      <input type="hidden" name="kind" value="ems-message" />
      <input type="hidden" name="id" value={id} />
      <button type="submit" aria-label="Supprimer le message" title="Supprimer" className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-danger-soft hover:text-danger">
        <Trash2 aria-hidden className="size-3.5" />
      </button>
    </form>
  );
}
