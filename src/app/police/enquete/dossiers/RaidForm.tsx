"use client";

import { useActionState, useRef, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { FormMessage, SubmitButton } from "@/components/form";
import { saveRaid, type FileState } from "./actions";
import { CHARGE_LABELS, RAID_SECTIONS } from "./raid";
import { area, field, lbl } from "../GroupForms";

/** Formulaire du dossier d'enquête et de descente, rubrique par rubrique. */
export function RaidForm({ file, values, defaults, autos }: { file: string; values: Record<string, string>; defaults: Record<string, string>; autos: Record<string, ReactNode> }) {
  const [state, action] = useActionState<FileState, FormData>(saveRaid, {});
  const charges = useRef<HTMLTextAreaElement>(null);
  const pick = useRef<HTMLInputElement>(null);
  const v = (k: string) => values[k] ?? defaults[k] ?? "";

  const addCharge = () => {
    const label = pick.current?.value.trim();
    if (!label || !charges.current) return;
    const box = charges.current;
    box.value = (box.value.trim() ? box.value.trimEnd() + "\n" : "") + label;
    pick.current!.value = "";
  };

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="file" value={file} />
      <section className="card grid gap-3 p-5 sm:grid-cols-3">
        <label className="sm:col-span-1">
          <span className={lbl}>Titre</span>
          <input name="title" defaultValue={v("title")} className={field} />
        </label>
        <label>
          <span className={lbl}>Cible</span>
          <input name="target" defaultValue={v("target")} className={field} />
        </label>
        <label>
          <span className={lbl}>Date</span>
          <input name="date" defaultValue={v("date")} placeholder="JJ / MM / AAAA" className={field} />
        </label>
      </section>

      {RAID_SECTIONS.map((s) => (
        <section key={s.title} className="card p-5">
          <h2 className="mb-3 text-[14px] font-semibold">{s.title}</h2>
          {s.note && <p className="mb-3 text-[12.5px] text-text-3">{s.note}</p>}
          {s.auto && autos[s.auto] && <div className="mb-3 rounded-md border border-dashed border-line bg-raised/40 px-3 py-2.5 text-[13px] text-text-2">{autos[s.auto]}</div>}
          {s.fields.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-3">
              {s.fields.map((f) =>
                f.type === "check" ? (
                  <label key={f.key} className="flex h-10 items-center gap-2.5 rounded-md border border-line px-3 text-[13.5px]">
                    <input type="checkbox" name={f.key} defaultChecked={!!values[f.key]} className="size-4 accent-[var(--accent)]" />
                    {f.label}
                  </label>
                ) : f.type === "area" ? (
                  <label key={f.key} className="sm:col-span-3">
                    <span className={lbl}>{f.label}</span>
                    <textarea ref={f.key === "charges" ? charges : undefined} name={f.key} defaultValue={v(f.key)} placeholder={f.placeholder ?? "N/A"} className={area} />
                  </label>
                ) : (
                  <label key={f.key}>
                    <span className={lbl}>{f.label}</span>
                    <input name={f.key} defaultValue={v(f.key)} placeholder={f.placeholder ?? "N/A"} className={field} />
                  </label>
                ),
              )}
              {s.fields.some((f) => f.key === "charges") && (
                <div className="flex gap-2 sm:col-span-3">
                  <input
                    ref={pick}
                    list="penal-charges"
                    placeholder="Chercher une infraction du Code pénal…"
                    aria-label="Infraction du Code pénal"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCharge();
                      }
                    }}
                    className={field}
                  />
                  <datalist id="penal-charges">
                    {CHARGE_LABELS.map((l) => <option key={l} value={l} />)}
                  </datalist>
                  <button type="button" onClick={addCharge} className="btn btn-ghost h-10 shrink-0">
                    <Plus aria-hidden className="size-4" /> Ajouter
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      ))}

      <div className="sticky bottom-0 flex items-center gap-3 border-t border-line bg-bg/95 py-3 backdrop-blur">
        <FormMessage state={state} />
        <div className="ml-auto">
          <SubmitButton>Enregistrer le dossier</SubmitButton>
        </div>
      </div>
    </form>
  );
}
