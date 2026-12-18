"use client";

import { useActionState } from "react";
import { FormMessage, Input, Textarea } from "@/components/form";
import { LinkViewer } from "@/components/LinkViewer";
import { saveMaintenance, type MaintState } from "./actions";

export function MaintenanceForm({ on, message, until }: { on: boolean; message?: string; until?: string }) {
  const [state, action, pending] = useActionState<MaintState, FormData>(saveMaintenance, {});
  return (
    <form action={action} className="card space-y-4 p-5">
      <Textarea name="message" label="Message affiché" rows={3} defaultValue={message} placeholder="Le MDT est en cours de mise à jour. Il revient très vite." hint="Laissez vide pour le message par défaut." />
      <Input name="until" type="datetime-local" label="Retour prévu" defaultValue={until} hint="Facultatif." />
      <FormMessage state={state} />
      <div className="flex flex-wrap gap-2">
        {on ? (
          <>
            <button type="submit" name="on" value="0" disabled={pending} className="btn btn-primary h-10">Terminer la maintenance</button>
            <button type="submit" name="on" value="1" disabled={pending} className="btn btn-ghost h-10">Mettre à jour le message</button>
          </>
        ) : (
          <button type="submit" name="on" value="1" disabled={pending} className="btn btn-danger h-10">Mettre le MDT en maintenance</button>
        )}
        <LinkViewer url="/maintenance" title="Page de maintenance" className="btn btn-ghost h-10">Voir la page</LinkViewer>
      </div>
    </form>
  );
}
