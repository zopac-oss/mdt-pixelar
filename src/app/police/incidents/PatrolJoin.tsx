"use client";

import { useActionState, useState } from "react";
import { Radio } from "lucide-react";
import { Modal } from "@/components/Modal";
import { FormMessage, SubmitButton } from "@/components/form";
import { cn } from "@/lib/cn";
import { joinPatrol, type IncidentState } from "./actions";
import { PATROLS, callSign, type PatrolCall } from "./patrol";

type A = { id: string; matricule: string; name: string };
const field = "h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent";

/** « Je suis sur place » : l'agent déclare sa patrouille et ses coéquipiers. */
export function PatrolJoin({ incident, me, agents }: { incident: string; me: A; agents: A[] }) {
  const [state, action] = useActionState<IncidentState, FormData>(joinPatrol, {});
  const [call, setCall] = useState<PatrolCall>("Adam");
  const [mates, setMates] = useState<string[]>(["", ""]);
  const size = PATROLS.find((p) => p.call === call)!.size;
  const crew = [me, ...mates.slice(0, size - 1).map((id) => agents.find((a) => a.id === id)).filter((a): a is A => !!a)];
  return (
    <Modal title="Je suis sur place" subtitle="Indiquez votre patrouille : Lincoln (seul), Adam (2 agents) ou Tango (3 agents)." triggerClass="btn btn-primary" trigger={<><Radio aria-hidden className="size-4" />Je suis sur place</>}>
      <form action={action} className="grid gap-4">
        <input type="hidden" name="incident" value={incident} />
        <div role="radiogroup" aria-label="Type de patrouille" className="grid grid-cols-3 gap-2">
          {PATROLS.map((p) => (
            <label key={p.call} className={cn("flex cursor-pointer flex-col items-center rounded-md border px-3 py-2.5 text-center transition-colors duration-150", call === p.call ? "border-accent bg-accent-soft" : "border-line bg-raised hover:border-line-strong")}>
              <input type="radio" name="call" value={p.call} checked={call === p.call} onChange={() => setCall(p.call)} className="sr-only" />
              <span className="text-[14px] font-semibold">{p.call}</span>
              <span className="text-[12px] text-text-3">{p.size} agent{p.size > 1 ? "s" : ""}</span>
            </label>
          ))}
        </div>
        {Array.from({ length: size - 1 }, (_, i) => (
          <label key={i} className="grid gap-1.5 text-[12.5px] font-medium text-text-2">
            Coéquipier {i + 1}
            <select name="mate" required value={mates[i] ?? ""} onChange={(e) => setMates((m) => Object.assign([...m], { [i]: e.target.value }))} className={field}>
              <option value="" disabled>Choisir un agent…</option>
              {agents.filter((a) => a.id !== me.id && !mates.some((m, j) => j !== i && m === a.id)).map((a) => <option key={a.id} value={a.id}>{a.matricule} | {a.name}</option>)}
            </select>
          </label>
        ))}
        <p className="rounded-md border border-line bg-raised px-3 py-2.5 text-[13.5px]">
          Indicatif : <strong className="tabular">{callSign(call, crew.map((a) => a.matricule))}</strong>
        </p>
        <FormMessage state={state} />
        <div className="flex justify-end"><SubmitButton>Enregistrer la patrouille</SubmitButton></div>
      </form>
    </Modal>
  );
}
