"use client";

import { Trash2 } from "lucide-react";
import { ConfirmSubmit } from "@/components/ConfirmAction";
import { deleteEntry } from "../registry/actions";

/** Bouton de suppression d'un message du canal (une copie reste dans le journal). */
export function DeleteMessage({ id }: { id: string }) {
  return (
    <form action={deleteEntry} className="ml-auto">
      <input type="hidden" name="kind" value="ems-message" />
      <input type="hidden" name="id" value={id} />
      <ConfirmSubmit ask="Supprimer ce message ? Une copie reste dans le journal." label="Supprimer le message" className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-danger-soft hover:text-danger">
        <Trash2 aria-hidden className="size-3.5" />
      </ConfirmSubmit>
    </form>
  );
}
