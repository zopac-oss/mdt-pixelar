"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { saveWebhooks, type GestionState } from "../actions";

type Hook = { id: string; label: string; hint: string; set: boolean };

/** Une ligne par type de document. Une adresse déjà enregistrée reste masquée : « Remplacer » la change. */
export function WebhookForm({ hooks }: { hooks: Hook[] }) {
  const [state, action] = useActionState<GestionState, FormData>(saveWebhooks, {});
  const [editing, setEditing] = useState<Record<string, boolean>>({});
  return (
    <form action={action} className="card divide-y divide-line">
      {hooks.map((h) => {
        const keep = h.set && !editing[h.id];
        return (
          <div key={h.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-center">
            <div>
              <label htmlFor={`wh-${h.id}`} className="block text-[13.5px] font-medium">{h.label}</label>
              <p className="text-[12px] text-text-3">{h.hint}</p>
            </div>
            {keep ? (
              <div className="flex flex-wrap items-center gap-2">
                <input type="hidden" name={h.id} value="__keep__" />
                <span id={`wh-${h.id}`} className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-raised px-3 text-[13px] text-text-2">
                  <span aria-hidden className="size-2 shrink-0 rounded-full bg-ok" /> Salon relié
                </span>
                <button type="button" className="btn btn-ghost h-10" onClick={() => setEditing((e) => ({ ...e, [h.id]: true }))}>Remplacer</button>
              </div>
            ) : (
              <input
                id={`wh-${h.id}`}
                name={h.id}
                type="url"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                placeholder="https://discord.com/api/webhooks/…"
                className="h-10 w-full min-w-0 rounded-md border border-line bg-panel px-3 font-mono text-[12.5px] outline-none focus:border-accent"
              />
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap items-center justify-end gap-3 px-5 py-4">
        <div className="mr-auto text-[13px]"><FormMessage state={state} /></div>
        <SubmitButton>Enregistrer</SubmitButton>
      </div>
    </form>
  );
}
