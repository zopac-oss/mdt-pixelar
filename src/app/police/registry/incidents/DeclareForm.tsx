"use client";

import { useActionState, useState } from "react";
import { CalendarClock, Link2, MapPin, Plus, Search, X } from "lucide-react";
import { Modal } from "@/components/Modal";
import { FormMessage, SubmitButton } from "@/components/form";
import { RichEditor } from "@/components/RichEditor";
import { PhotoInput } from "@/components/PhotoInput";
import { declareIncident } from "./actions";
import { INCIDENT_TYPES, METRO_ONLY_TYPE } from "./types";

type Option = { id: string; name: string; detail?: string };
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const field = "h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent";

function localNow() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

/** Agents concernés : recherche par matricule ou nom, puces retirables. */
function AgentPick({ agents }: { agents: Option[] }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string[]>([]);
  const hits = q.trim() ? agents.filter((a) => !sel.includes(a.id) && norm(`${a.name} ${a.detail ?? ""}`).includes(norm(q.trim()))).slice(0, 6) : [];
  return (
    <div>
      {sel.map((id) => <input key={id} type="hidden" name="agent" value={id} />)}
      {sel.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-2">
          {sel.map((id) => {
            const a = agents.find((x) => x.id === id);
            return (
              <li key={id} className="flex h-8 items-center gap-2 rounded-md border border-line-strong bg-raised pr-1 pl-3 text-[13px]">
                {a?.name}
                <button type="button" aria-label={`Retirer ${a?.name}`} onClick={() => setSel(sel.filter((s) => s !== id))} className="grid size-6 place-items-center rounded text-text-3 hover:bg-hover hover:text-text">
                  <X aria-hidden className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
        <input aria-label="Rechercher un agent" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un agent (matricule, nom)…" className={`${field} pl-9`} />
        {hits.length > 0 && (
          <ul className="absolute top-[calc(100%+4px)] right-0 left-0 z-10 overflow-hidden rounded-[var(--radius)] border border-line-strong bg-panel py-1 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.7)]">
            {hits.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => { setSel([...sel, a.id]); setQ(""); }} className="flex w-full items-center justify-between px-3 py-2 text-left text-[13.5px] hover:bg-hover">
                  {a.name}
                  <span className="text-[12px] text-text-3">{a.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Bouton « Déclarer un incident » et sa fenêtre. */
export function DeclareIncident({ agents, incidents }: { agents: Option[]; incidents: Option[] }) {
  const [state, action] = useActionState(declareIncident, {});
  return (
    <Modal trigger={<><Plus aria-hidden className="size-4" />Déclarer un incident</>} title="Déclarer un incident" subtitle="Les faits, les agents concernés, le récit et les photos." width={680}>
      {(close) => (
        <form action={action} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-[12.5px] font-medium text-text-2">
              <span>Date et heure <span className="text-danger">*</span></span>
              <span className="relative">
                <CalendarClock aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
                <input type="datetime-local" name="at" required defaultValue={localNow()} className={`${field} pl-9 tabular`} />
              </span>
            </label>
            <label className="grid gap-1.5 text-[12.5px] font-medium text-text-2">
              <span>Type d&apos;incident <span className="text-danger">*</span></span>
              <select name="type" required defaultValue="" className={field}>
                <option value="" disabled>Choisir…</option>
                {INCIDENT_TYPES.map((t) => <option key={t} value={t}>{t === METRO_ONLY_TYPE ? `${t} (Metropolitan Division)` : t}</option>)}
              </select>
            </label>
          </div>
          <div className="grid gap-1.5 text-[12.5px] font-medium text-text-2">
            <span>Agents concernés</span>
            <AgentPick agents={agents} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-[12.5px] font-medium text-text-2">
              <span>Lieu</span>
              <span className="relative">
                <MapPin aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
                <input name="place" maxLength={120} placeholder="Ex. Vinewood Boulevard" className={`${field} pl-9`} />
              </span>
            </label>
            <label className="grid gap-1.5 text-[12.5px] font-medium text-text-2">
              <span>Incident actif lié</span>
              <span className="relative">
                <Link2 aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
                <select name="incident" defaultValue="" className={`${field} pl-9`}>
                  <option value="">Aucun</option>
                  {incidents.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
              </span>
            </label>
          </div>
          <div className="grid gap-1.5 text-[12.5px] font-medium text-text-2">
            <span>Récit <span className="text-danger">*</span></span>
            <RichEditor name="story" placeholder="Décrivez ce qui s'est passé, dans l'ordre : arrivée, déroulé, blessés, fin de l'intervention…" minHeight={200} />
          </div>
          <PhotoInput label="Photos" name="photo" max={6} />
          <label className="flex items-start gap-2.5 rounded-md border border-line bg-raised px-3 py-2.5 text-[13px]">
            <input type="checkbox" name="spvOnly" className="mt-0.5 size-4 accent-[var(--accent)]" />
            <span>
              <span className="block font-medium">Réservé à la supervision (SPV)</span>
              <span className="block text-[12px] text-text-3">Seuls la Supervisor team, le commandement et vous pourrez lire ce rapport.</span>
            </span>
          </label>
          <FormMessage state={state} />
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button type="button" onClick={close} className="btn btn-ghost">Annuler</button>
            <SubmitButton>Enregistrer</SubmitButton>
          </div>
        </form>
      )}
    </Modal>
  );
}
