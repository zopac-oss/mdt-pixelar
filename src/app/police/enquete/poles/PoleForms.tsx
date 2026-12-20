"use client";

import { useActionState } from "react";
import { UserMinus } from "lucide-react";
import { ConfirmSubmit } from "@/components/ConfirmAction";
import { Checkbox, FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { Modal } from "@/components/Modal";
import { setAco, setPoleMember } from "./actions";
import { addDogBehavior, addDogCert, saveDog, saveVet } from "../rapports/actions";
import { PhotoInput } from "@/components/PhotoInput";

const small = "h-9 rounded-md border border-line bg-raised px-2 text-[13px] outline-none focus:border-accent";

/** Ligne de l'effectif : grade de pôle modifiable (enregistré au choix), retrait en deux clics. */
export function MemberRow({ pole, agent, name, rank, ranks }: { pole: string; agent: string; name: string; rank?: string; ranks: readonly string[] }) {
  const [state, action] = useActionState(setPoleMember, {});
  return (
    <div className="px-5 py-2">
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-[13.5px]">{name}</span>
        <form action={action}>
          <input type="hidden" name="pole" value={pole} />
          <input type="hidden" name="agent" value={agent} />
          <select name="rank" defaultValue={rank ?? ""} aria-label={`Grade de pôle de ${name}`} className={small} onChange={(e) => e.currentTarget.form?.requestSubmit()}>
            <option value="">Sans grade</option>
            {ranks.map((r) => <option key={r}>{r}</option>)}
          </select>
        </form>
        <form action={action}>
          <input type="hidden" name="pole" value={pole} />
          <input type="hidden" name="agent" value={agent} />
          <input type="hidden" name="op" value="remove" />
          <ConfirmSubmit ask={`Retirer ${name} du pôle ?`} label={`Retirer ${name} du pôle`} className="grid size-9 place-items-center rounded-md text-text-3 hover:bg-danger-soft hover:text-danger">
            <UserMinus aria-hidden className="size-4" />
          </ConfirmSubmit>
        </form>
      </div>
      {state.error && <p className="mt-1 text-[12.5px] text-danger">{state.error}</p>}
    </div>
  );
}

export function AddMember({ pole, ranks, agents }: { pole: string; ranks: readonly string[]; agents: { id: string; name: string }[] }) {
  const [state, action] = useActionState(setPoleMember, {});
  return (
    <form action={action} className="grid gap-3 px-5 pb-5 sm:grid-cols-[minmax(0,1fr)_200px_auto] sm:items-end">
      <input type="hidden" name="pole" value={pole} />
      <Select label="Agent de la Metro" name="agent" required options={agents.map((a) => ({ value: a.id, label: a.name }))} placeholder={agents.length ? "Choisir…" : "Tous les agents Metro y sont déjà"} />
      <Select label="Grade de pôle" name="rank" options={[...ranks]} allowEmpty placeholder="Sans grade" />
      <SubmitButton>Ajouter au pôle</SubmitButton>
      {(state.error || state.ok) && <div className="sm:col-span-3"><FormMessage state={state} /></div>}
    </form>
  );
}

export function AcoForm({ agents, current }: { agents: { id: string; name: string }[]; current: { id: string; name: string }[] }) {
  const [state, action] = useActionState(setAco, {});
  return (
    <Modal title="Assistant Commanding Officer" subtitle="Captain I · ACO de la Metropolitan Division" triggerClass="btn btn-ghost h-9" trigger="Nommer l'ACO">
      <form action={action} className="space-y-3">
        <Select label="Agent" name="agent" required options={agents.map((a) => ({ value: a.id, label: a.name }))} />
        <SubmitButton>Nommer ACO</SubmitButton>
        {(state.error || state.ok) && <FormMessage state={state} />}
      </form>
      {current.length > 0 && (
        <ul className="mt-4 divide-y divide-line rounded-md border border-line">
          {current.map((c) => (
            <li key={c.id}>
              <form action={action} className="flex items-center gap-2 px-3 py-1.5 text-[13.5px]">
                <input type="hidden" name="agent" value={c.id} />
                <input type="hidden" name="op" value="remove" />
                <span className="flex-1">{c.name}</span>
                <ConfirmSubmit ask="Retirer l'ACO ?" label={`Retirer ${c.name}`} className="btn btn-ghost h-8 text-[12.5px]">Retirer</ConfirmSubmit>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

export function DogForm({ dog, handlers, specialties, statuses }: { dog?: { id: string; name: string; breed?: string; handlerId?: string; specialties: string[]; status: string; notes?: string; photo?: string }; handlers: { id: string; name: string }[]; specialties: readonly string[]; statuses: readonly string[] }) {
  const [state, action] = useActionState(saveDog, {});
  return (
    <Modal title={dog ? `Fiche de ${dog.name}` : "Ajouter un chien"} triggerClass={dog ? "btn btn-ghost h-8 text-[12.5px]" : "btn btn-primary h-9"} trigger={dog ? "Modifier" : "Ajouter un chien"}>
      <form action={action} className="space-y-3">
        <input type="hidden" name="id" value={dog?.id ?? ""} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Nom" name="name" required maxLength={40} defaultValue={dog?.name} />
          <Input label="Race" name="breed" maxLength={60} defaultValue={dog?.breed} placeholder="Berger malinois…" />
          <Select label="Maître-chien" name="handler" options={handlers.map((h) => ({ value: h.id, label: h.name }))} allowEmpty placeholder="Aucun" defaultValue={dog?.handlerId ?? ""} />
          <Select label="Statut" name="status" required options={[...statuses]} defaultValue={dog?.status ?? "Actif"} />
        </div>
        <fieldset className="space-y-1.5">
          <legend className="mb-1 text-[13px] font-medium text-text-2">Spécialisations</legend>
          {specialties.map((s) => <Checkbox key={s} name="specialties" value={s} label={s} defaultChecked={dog?.specialties.includes(s)} />)}
        </fieldset>
        <PhotoInput label={dog?.photo ? "Nouvelle photo (remplace l'actuelle)" : "Photo du chien"} name="photo" max={1} />
        {dog?.photo && <Checkbox name="removePhoto" value="1" label="Retirer la photo actuelle" />}
        <Textarea label="Notes" name="notes" maxLength={1000} defaultValue={dog?.notes} className="min-h-20" />
        <SubmitButton>Enregistrer</SubmitButton>
        {(state.error || state.ok) && <FormMessage state={state} />}
      </form>
    </Modal>
  );
}

export function VetForm({ dogs, kinds, fitness, dog }: { dogs: { id: string; name: string }[]; kinds: readonly string[]; fitness: readonly string[]; dog?: string }) {
  const [state, action] = useActionState(saveVet, {});
  const today = new Date().toISOString().slice(0, 10);
  return (
    <Modal title="Nouvelle visite vétérinaire" triggerClass={dog ? "btn btn-ghost h-8 text-[12.5px]" : "btn btn-primary h-9"} trigger={dog ? "Ajouter une visite" : "Nouvelle visite"}>
      <form action={action} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Chien" name="dog" required options={dogs.map((d) => ({ value: d.id, label: d.name }))} defaultValue={dog ?? ""} />
          <Input label="Date de la visite" name="date" type="date" required defaultValue={today} />
          <Select label="Type" name="kind" required options={[...kinds]} />
          <Select label="Aptitude au service" name="fitness" required options={[...fitness]} defaultValue="Apte" />
          <Input label="Vétérinaire" name="vet" maxLength={60} placeholder="Nom ou clinique" />
          <Input label="Prochain rendez-vous" name="next" type="date" />
        </div>
        <Textarea label="Observations et soins" name="notes" maxLength={2000} className="min-h-20" placeholder="Diagnostic, vaccin, traitement, consignes…" />
        <SubmitButton>Enregistrer la visite</SubmitButton>
        {(state.error || state.ok) && <FormMessage state={state} />}
      </form>
    </Modal>
  );
}

export function DogCertForm({ dog, certs }: { dog: string; certs: readonly string[] }) {
  const [state, action] = useActionState(addDogCert, {});
  return (
    <Modal title="Nouvelle certification" triggerClass="btn btn-primary h-9" trigger="Ajouter une certification">
      <form action={action} className="space-y-3">
        <input type="hidden" name="dog" value={dog} />
        <Select label="Certification" name="label" required options={[...certs]} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Obtenue le" name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
          <Input label="Valable jusqu'au" name="expires" type="date" />
        </div>
        <SubmitButton>Enregistrer</SubmitButton>
        {(state.error || state.ok) && <FormMessage state={state} />}
      </form>
    </Modal>
  );
}

export function DogBehaviorForm({ dog, levels }: { dog: string; levels: readonly string[] }) {
  const [state, action] = useActionState(addDogBehavior, {});
  return (
    <Modal title="Observation de comportement" triggerClass="btn btn-primary h-9" trigger="Nouvelle observation">
      <form action={action} className="space-y-3">
        <input type="hidden" name="dog" value={dog} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Date" name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
          <Select label="Appréciation" name="level" required options={[...levels]} defaultValue="Positif" />
        </div>
        <Textarea label="Observation" name="text" required maxLength={2000} className="min-h-24" placeholder="Réaction au bruit, sociabilité, motivation, obéissance, agressivité…" />
        <SubmitButton>Enregistrer</SubmitButton>
        {(state.error || state.ok) && <FormMessage state={state} />}
      </form>
    </Modal>
  );
}
