"use client";

import { Trash2 } from "lucide-react";
import { deleteEntry } from "./actions";

/** Supprime une plainte, une déposition ou un interrogatoire (une copie reste dans le journal). */
export function DeleteStatement({ id, label }: { id: string; label: string }) {
  return (
    <form action={deleteEntry} onSubmit={(e) => !confirm(`Supprimer ${label} ? Une copie reste dans le journal.`) && e.preventDefault()}>
      <input type="hidden" name="kind" value="statement" />
      <input type="hidden" name="id" value={id} />
      <button type="submit" aria-label={`Supprimer ${label}`} title="Supprimer" className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-danger-soft hover:text-danger">
        <Trash2 aria-hidden className="size-4" />
      </button>
    </form>
  );
}
