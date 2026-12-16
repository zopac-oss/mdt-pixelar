"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { addEntry, setEntryStatus, type EntryState, type RegisterKind } from "./actions";
import { PhotoInput } from "@/components/PhotoInput";

export type FieldSpec =
  | { name: string; label: string; type: "text" | "number" | "datetime-local"; required?: boolean; placeholder?: string; hint?: string; defaultValue?: string }
  | { name: string; label: string; type: "select"; options: string[]; required?: boolean; defaultValue?: string }
  | { name: string; label: string; type: "textarea"; required?: boolean; placeholder?: string }
  | { name: string; label: string; type: "citizen"; required?: boolean }
  | { name: string; label: string; type: "photos"; required?: boolean; max?: number }
  | { name: string; type: "hidden"; value: string };

/** Bouton « Ajouter » qui déplie un petit formulaire au-dessus du registre. */
export function EntryForm({
  kind,
  button,
  title,
  fields,
  citizens,
}: {
  kind: RegisterKind;
  button: string;
  title: string;
  fields: FieldSpec[];
  citizens: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary">
        <Plus aria-hidden className="size-4" />
        {button}
      </button>
    );
  return (
    <div className="mb-6 w-full card p-5">
      <EntryFormBody kind={kind} title={title} fields={fields} citizens={citizens} onClose={() => setOpen(false)} />
    </div>
  );
}

/** Le formulaire lui-même : dans un registre ou dans une fenêtre de la fiche citoyen. */
export function EntryFormBody({
  kind,
  title,
  fields,
  citizens,
  onClose,
  onDone,
  wide = true,
}: {
  kind: RegisterKind;
  title: string;
  fields: FieldSpec[];
  citizens: { id: string; name: string }[];
  onClose: () => void;
  onDone?: () => void;
  wide?: boolean;
}) {
  const [state, action] = useActionState<EntryState, FormData>(addEntry.bind(null, kind), {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state.ok) return;
    ref.current?.reset();
    onDone?.();
  }, [state, onDone]);

  return (
    <form ref={ref} action={action}>
      <h2 className="mb-4 text-[15px] font-semibold">{title}</h2>
      <div className={wide ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-4 sm:grid-cols-2"}>
        {fields.map((f) => {
          if (f.type === "hidden") return <input key={f.name} type="hidden" name={f.name} value={f.value} />;
          if (f.type === "textarea")
            return (
              <div key={f.name} className="col-span-full">
                <Textarea label={f.label} name={f.name} required={f.required} placeholder={f.placeholder} className="min-h-20" />
              </div>
            );
          if (f.type === "select")
            return <Select key={f.name} label={f.label} name={f.name} required={f.required} allowEmpty={!f.required} placeholder={f.required ? "Choisir…" : "—"} defaultValue={f.defaultValue ?? ""} options={f.options} />;
          if (f.type === "photos")
            return (
              <div key={f.name} className="col-span-full">
                <PhotoInput label={f.label} name={f.name} max={f.max ?? 5} side={1280} required={f.required} />
              </div>
            );
          if (f.type === "citizen")
            return (
              <label key={f.name} className="block space-y-1.5">
                <span className="block text-[13px] font-medium text-text-2">{f.label}</span>
                <select name={f.name} required={f.required} defaultValue="" className="h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent">
                  <option value="" disabled={f.required}>{citizens.length ? (f.required ? "Choisir un citoyen…" : "Aucun") : "Aucun citoyen recensé"}</option>
                  {citizens.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </label>
            );
          return <Input key={f.name} label={f.label} name={f.name} type={f.type} required={f.required} placeholder={f.placeholder} hint={f.hint} defaultValue={f.defaultValue} min={f.type === "number" ? 1 : undefined} />;
        })}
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

/** Change le statut d'une entrée dès qu'on choisit une autre valeur. */
export function StatusSelect({ kind, id, status, options }: { kind: RegisterKind; id: string; status: string; options: string[] }) {
  return (
    <form action={setEntryStatus}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <select
        key={status}
        name="status"
        defaultValue={status}
        aria-label="Changer le statut"
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="h-8 rounded-md border border-line bg-raised px-2 text-[12.5px] outline-none focus:border-accent"
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </form>
  );
}
