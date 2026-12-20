"use client";

import { useActionState, useState } from "react";
import { FormMessage, Select, SubmitButton, Textarea } from "@/components/form";
import { Modal } from "@/components/Modal";
import { addDecision, setClearance, setRank, type CommandState } from "./actions";

type Opt = { value: string; label: string };

/** Nomination, promotion, rétrogradation : Platoon, agent, nouveau grade, motif. */
export function RankForm({ poles, ranks, agents, current }: { poles: Opt[]; ranks: Record<string, readonly string[]>; agents: Opt[]; current: Record<string, Record<string, string | undefined>> }) {
  const [state, action] = useActionState<CommandState, FormData>(setRank, {});
  const [pole, setPole] = useState(poles[0]?.value ?? "");
  const [agent, setAgent] = useState("");
  const now = agent ? current[agent]?.[pole] : undefined;
  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Platoon" name="pole" required options={poles} value={pole} onChange={(e) => setPole(e.target.value)} />
        <Select label="Agent" name="agent" required options={agents} value={agent} onChange={(e) => setAgent(e.target.value)} hint={agent ? `Grade actuel : ${now ?? "pas dans ce Platoon"}` : undefined} />
      </div>
      <Select key={pole} label="Nouveau grade" name="rank" required options={[...(ranks[pole] ?? []).map((r, i) => ({ value: r, label: i === 0 ? `${r} (chef de pôle)` : r })), { value: "__remove", label: "Retirer du Platoon" }]} />
      <Textarea label="Motif" name="reason" maxLength={1000} className="min-h-16" placeholder="Raison de la décision (gardée dans l'historique)" />
      <FormMessage state={state} />
      <SubmitButton>Enregistrer la décision</SubmitButton>
    </form>
  );
}

export function ClearanceForm({ file, agents }: { file: string; agents: Opt[] }) {
  const [state, action] = useActionState<CommandState, FormData>(setClearance, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="file" value={file} />
      <div className="min-w-56 flex-1"><Select label="Donner l'accès à" name="agent" required options={agents} /></div>
      <SubmitButton>Habiliter</SubmitButton>
      {state.error && <div className="basis-full"><FormMessage state={state} /></div>}
    </form>
  );
}

export function DecisionForm({ kinds, poles, agents }: { kinds: readonly string[]; poles: Opt[]; agents: Opt[] }) {
  const [state, action] = useActionState<CommandState, FormData>(addDecision, {});
  return (
    <Modal title="Nouvelle décision" width={560} triggerClass="btn btn-primary h-9" trigger="Noter une décision">
      <form action={action} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <Select label="Type" name="kind" required options={[...kinds]} defaultValue={kinds[0]} />
          <Select label="Platoon" name="pole" options={poles} allowEmpty placeholder="Toute la Metro" />
          <Select label="Agent" name="agent" options={agents} allowEmpty placeholder="Aucun" />
        </div>
        <Textarea label="Décision" name="text" required maxLength={2000} className="min-h-24" />
        <FormMessage state={state} />
        <SubmitButton>Enregistrer</SubmitButton>
      </form>
    </Modal>
  );
}
