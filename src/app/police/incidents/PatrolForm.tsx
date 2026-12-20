"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { Modal } from "@/components/Modal";
import { FormMessage, SubmitButton } from "@/components/form";
import { cn } from "@/lib/cn";
import { savePatrol, type IncidentState } from "./actions";
import { PATROLS, callSign, type Patrol, type PatrolCall } from "./patrol";

export type PatrolAgent = { id: string; matricule: string; name: string; present?: boolean };
const field = "h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent";

/**
 * Fenêtre de patrouille : Lincoln (1), Adam (2) ou Tango (3 agents), et le véhicule affecté.
 * Avec `self`, l'agent se déclare lui-même (« Je suis sur place ») ; sinon on choisit tous les agents
 * (identifier une patrouille sur place, ou en modifier une avec `patrol`).
 */
export function PatrolForm({
  incident,
  agents,
  self,
  patrol,
  trigger,
  triggerClass,
  triggerLabel,
  title,
  subtitle,
}: {
  incident: string;
  agents: PatrolAgent[];
  self?: PatrolAgent;
  patrol?: Pick<Patrol, "id" | "call" | "agentIds" | "vehicle">;
  trigger: ReactNode;
  triggerClass?: string;
  triggerLabel?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <Modal title={title} subtitle={subtitle} trigger={trigger} triggerClass={triggerClass} triggerLabel={triggerLabel}>
      {(close) => <PatrolFields incident={incident} agents={agents} self={self} patrol={patrol} close={close} />}
    </Modal>
  );
}

function PatrolFields({ incident, agents, self, patrol, close }: { incident: string; agents: PatrolAgent[]; self?: PatrolAgent; patrol?: Pick<Patrol, "id" | "call" | "agentIds" | "vehicle">; close: () => void }) {
  const [call, setCall] = useState<PatrolCall>(patrol?.call ?? "Adam");
  const [members, setMembers] = useState<string[]>(() => {
    const start = patrol?.agentIds ?? (self ? [self.id] : []);
    return [0, 1, 2].map((i) => start[i] ?? "");
  });
  const [state, action] = useActionState<IncidentState, FormData>(async (prev, data) => {
    const res = await savePatrol(prev, data);
    // Une nouvelle patrouille enregistrée : le formulaire repart vide
    if (res.ok && !patrol) setMembers([self?.id ?? "", "", ""]);
    return res;
  }, {});
  const size = PATROLS.find((p) => p.call === call)!.size;
  const first = self ? 1 : 0;
  const crew = members.slice(0, size).map((id) => agents.find((a) => a.id === id) ?? (self?.id === id ? self : undefined));

  // Enregistré : on referme la fenêtre
  useEffect(() => {
    if (state.ok) close();
  }, [state, close]);

  const present = agents.filter((a) => a.present);
  const others = agents.filter((a) => !a.present);
  const options = (i: number) => {
    const free = (a: PatrolAgent) => a.id !== self?.id && !members.some((m, j) => j !== i && j < size && m === a.id);
    const opt = (a: PatrolAgent) => <option key={a.id} value={a.id}>{a.matricule} | {a.name}</option>;
    return (
      <>
        <option value="" disabled>Choisir un agent…</option>
        {present.some(free) && <optgroup label="Sur place">{present.filter(free).map(opt)}</optgroup>}
        {others.some(free) && <optgroup label="Autres agents">{others.filter(free).map(opt)}</optgroup>}
      </>
    );
  };

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="incident" value={incident} />
      {patrol && <input type="hidden" name="patrol" value={patrol.id} />}
      {self && <input type="hidden" name="member" value={self.id} />}
      <div role="radiogroup" aria-label="Type de patrouille" className="grid grid-cols-3 gap-2">
        {PATROLS.map((p) => (
          <label key={p.call} className={cn("flex cursor-pointer flex-col items-center rounded-md border px-3 py-2.5 text-center transition-colors duration-150", call === p.call ? "border-accent bg-accent-soft" : "border-line bg-raised hover:border-line-strong")}>
            <input type="radio" name="call" value={p.call} checked={call === p.call} onChange={() => setCall(p.call)} className="sr-only" />
            <span className="text-[14px] font-semibold">{p.call}</span>
            <span className="text-[12px] text-text-3">{p.size} agent{p.size > 1 ? "s" : ""}</span>
          </label>
        ))}
      </div>
      {Array.from({ length: size - first }, (_, k) => {
        const i = k + first;
        return (
          <label key={i} className="grid gap-1.5 text-[12.5px] font-medium text-text-2">
            {self ? `Coéquipier ${k + 1}` : `Agent ${i + 1}`}
            <select name="member" required value={members[i] ?? ""} onChange={(e) => setMembers((m) => Object.assign([...m], { [i]: e.target.value }))} className={field}>
              {options(i)}
            </select>
          </label>
        );
      })}
      <label className="grid gap-1.5 text-[12.5px] font-medium text-text-2">
        <span>Véhicule affecté <span className="font-normal text-text-3">(facultatif, pour partir en poursuite)</span></span>
        <input name="vehicle" defaultValue={patrol?.vehicle ?? ""} maxLength={60} placeholder="Ex. Crown Victoria · 12ABC345" className={field} />
      </label>
      <p className="rounded-md border border-line bg-raised px-3 py-2.5 text-[13.5px]">
        Indicatif : <strong className="tabular">{callSign(call, crew.map((a) => a?.matricule ?? "…"))}</strong>
      </p>
      <FormMessage state={state} />
      <div className="flex justify-end"><SubmitButton>Enregistrer la patrouille</SubmitButton></div>
    </form>
  );
}
