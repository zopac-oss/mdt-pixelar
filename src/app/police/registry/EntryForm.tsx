"use client";

import { useActionState, useEffect, useRef } from "react";
import { Plus } from "lucide-react";
import { FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { addEntry, setEntryStatus, type EntryState, type RegisterKind } from "./actions";
import { PhotoInput } from "@/components/PhotoInput";
import { Modal } from "@/components/Modal";
import { CitizenCombo } from "@/components/CitizenCombo";
import { RichEditor } from "@/components/RichEditor";
import { QaField } from "./QaField";
import { ReportPick, type ReportOpt } from "./ReportPick";

export type FieldSpec =
  | { name: string; label: string; type: "text" | "number" | "datetime-local"; required?: boolean; placeholder?: string; hint?: string; defaultValue?: string }
  | { name: string; label: string; type: "select"; options: string[]; required?: boolean; defaultValue?: string }
  | { name: string; label: string; type: "textarea"; required?: boolean; placeholder?: string }
  | { name: string; label: string; type: "richtext"; required?: boolean; placeholder?: string; minHeight?: number }
  | { name: string; label: string; type: "citizen"; required?: boolean }
  | { name: string; label: string; type: "photos"; required?: boolean; max?: number }
  | { name: string; type: "qa" }
  | { name: string; label: string; type: "report"; reports: ReportOpt[]; citizen?: string; who?: string }
  | { name: string; type: "hidden"; value: string };

/** Bouton « Ajouter » (en haut à droite de la page) qui ouvre le formulaire dans une fenêtre. */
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
  return (
    <Modal trigger={<><Plus aria-hidden className="size-4" />{button}</>} title={title} width={720}>
      {(close) => <EntryFormBody kind={kind} title="" fields={fields} citizens={citizens} onClose={close} onDone={close} wide={false} />}
    </Modal>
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
  values,
}: {
  kind: RegisterKind;
  title: string;
  fields: FieldSpec[];
  /** Valeurs de la fiche modifiée (avec son id). */
  values?: Record<string, string>;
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
      {title && <h2 className="mb-4 text-[15px] font-semibold">{title}</h2>}
      {values?.id && <input type="hidden" name="id" value={values.id} />}
      <div className={wide ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-4 sm:grid-cols-2"}>
        {fields.map((f) => {
          if (f.type === "hidden") return <input key={f.name} type="hidden" name={f.name} value={f.value} />;
          if (f.type === "qa") return <QaField key={f.name} />;
          if (f.type === "report") return <ReportPick key={f.name} name={f.name} label={f.label} reports={f.reports} citizen={f.citizen} who={f.who} />;
          const dv = values?.[f.name];
          if (f.type === "textarea")
            return (
              <div key={f.name} className="col-span-full">
                <Textarea label={f.label} name={f.name} required={f.required} placeholder={f.placeholder} defaultValue={dv} className="min-h-20" />
              </div>
            );
          if (f.type === "richtext")
            return (
              <div key={`${f.name}-${values?.id ?? "new"}`} className="col-span-full space-y-1.5">
                <span className="text-[13px] font-medium text-text">
                  {f.label}
                  {f.required && <span className="ml-1 text-danger">*</span>}
                </span>
                <RichEditor name={f.name} initial={dv ?? ""} minHeight={f.minHeight ?? 200} placeholder={f.placeholder} />
              </div>
            );
          if (f.type === "select")
            return <Select key={f.name} label={f.label} name={f.name} required={f.required} allowEmpty={!f.required} placeholder={f.required ? "Choisir…" : "—"} defaultValue={dv ?? f.defaultValue ?? ""} options={dv && !f.options.includes(dv) ? [dv, ...f.options] : f.options} />;
          if (f.type === "photos")
            return (
              <div key={f.name} className="col-span-full">
                <PhotoInput label={f.label} name={f.name} max={f.max ?? 5} side={1280} required={f.required} />
              </div>
            );
          if (f.type === "citizen")
            return (
              <CitizenCombo key={f.name} label={f.label} name={f.name} citizens={citizens} defaultId={dv} placeholder={citizens.length ? (f.required ? "Tapez le nom du citoyen…" : "Tapez un nom (facultatif)…") : "Aucun citoyen recensé"} />
            );
          return <Input key={f.name} label={f.label} name={f.name} type={f.type} required={f.required} placeholder={f.placeholder} hint={f.hint} defaultValue={dv ?? f.defaultValue} min={f.type === "number" ? 1 : undefined} />;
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