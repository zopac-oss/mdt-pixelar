import { Trash2 } from "lucide-react";
import { ConfirmAction } from "@/components/ConfirmAction";

/** Corbeille d'une ligne de registre : confirmation, puis suppression (une copie reste dans le journal). */
export function RowDelete({ action, label }: { action: () => Promise<unknown>; label: string }) {
  return (
    <ConfirmAction
      action={action}
      ask={`Supprimer ${label} ? Une copie reste dans le journal.`}
      label={`Supprimer ${label}`}
      className="relative z-[1] grid size-8 shrink-0 place-items-center rounded-md text-text-3 hover:bg-danger-soft hover:text-danger"
    >
      <Trash2 aria-hidden className="size-4" />
    </ConfirmAction>
  );
}
