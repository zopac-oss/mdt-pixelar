"use client";

import { useActionState, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Checkbox, FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { Modal, ModalActions } from "@/components/Modal";
import { RichEditor } from "@/components/RichEditor";
import { PhotoInput } from "@/components/PhotoInput";
import { saveDoc, saveEvent, saveOutfit, saveVehicle, type HomeState } from "./actions";
import { DOC_CATEGORIES, EVENT_KINDS, VEHICLE_CATEGORIES, type MetroDoc, type MetroEvent, type MetroOutfit, type MetroVehicle } from "./types";

type Opt = { value: string; label: string };

/** Ferme la fenêtre quand l'enregistrement a réussi. */
function useSaved(action: (s: HomeState, f: FormData) => Promise<HomeState>, close: () => void) {
  const [state, run] = useActionState<HomeState, FormData>(action, {});
  useEffect(() => {
    if (state.ok) close();
  }, [state, close]);
  return [state, run] as const;
}

const trigger = (edit: boolean, label: string) => (edit ? "Modifier" : <><Plus aria-hidden className="size-4" /> {label}</>);
const triggerClass = (edit: boolean) => (edit ? "btn btn-ghost h-9" : "btn btn-primary h-9");

/* ---------- Calendrier ---------- */

export function EventForm({ event, scopes, agents, day }: { event?: MetroEvent; scopes: Opt[]; agents: Opt[]; day?: string }) {
  return (
    <Modal title={event ? "Modifier l'événement" : "Nouvel événement"} width={600} triggerClass={triggerClass(!!event)} trigger={trigger(!!event, "Nouvel événement")}>
      {(close) => <EventFields close={close} event={event} scopes={scopes} agents={agents} day={day} />}
    </Modal>
  );
}
function EventFields({ close, event, scopes, agents, day }: { close: () => void; event?: MetroEvent; scopes: Opt[]; agents: Opt[]; day?: string }) {
  const [state, action] = useSaved(saveEvent, close);
  const [kind, setKind] = useState<string>(event?.kind ?? "Réunion");
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={event?.id ?? ""} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Type" name="kind" required options={[...EVENT_KINDS]} value={kind} onChange={(e) => setKind(e.target.value)} />
        <Select label="Pour" name="pole" required options={scopes} defaultValue={event?.pole ?? scopes[0]?.value} />
      </div>
      <Input label="Titre" name="title" required maxLength={100} defaultValue={event?.title} placeholder="Ex. Briefing mensuel, examen Detective II…" />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2"><Input label="Début" name="start" type="datetime-local" required defaultValue={event?.start ?? (day ? `${day}T20:00` : undefined)} /></div>
        <Input label="Fin" name="end" type="time" defaultValue={event?.end} />
      </div>
      <Input label="Lieu" name="place" maxLength={100} defaultValue={event?.place} placeholder="Mission Row, salle de briefing…" />
      <Textarea label="Détails" name="description" maxLength={3000} defaultValue={event?.description} className="min-h-20" />
      {kind === "Convocation" && (
        <fieldset className="min-w-0">
          <legend className="mb-1.5 text-[13px] font-medium text-text-2">Agents convoqués (aucun coché : tout le Platoon choisi)</legend>
          <div className="grid max-h-44 gap-2 overflow-y-auto rounded-md border border-line p-3 sm:grid-cols-2">
            {agents.map((a) => <Checkbox key={a.value} name="invitees" value={a.value} label={a.label} defaultChecked={event?.invitees.includes(a.value)} />)}
          </div>
        </fieldset>
      )}
      <FormMessage state={state} />
      <ModalActions onCancel={close}><SubmitButton>Enregistrer</SubmitButton></ModalActions>
    </form>
  );
}

/* ---------- Bibliothèque ---------- */

export function DocForm({ doc, scopes }: { doc?: MetroDoc; scopes: Opt[] }) {
  return (
    <Modal title={doc ? "Modifier le document" : "Nouveau document"} width={860} triggerClass={triggerClass(!!doc)} trigger={trigger(!!doc, "Nouveau document")}>
      {(close) => <DocFields close={close} doc={doc} scopes={scopes} />}
    </Modal>
  );
}
function DocFields({ close, doc, scopes }: { close: () => void; doc?: MetroDoc; scopes: Opt[] }) {
  const [state, action] = useSaved(saveDoc, close);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={doc?.id ?? ""} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-3"><Input label="Titre" name="title" required maxLength={120} defaultValue={doc?.title} placeholder="Ex. Règlement intérieur du Platoon B" /></div>
        <Select label="Catégorie" name="category" required options={[...DOC_CATEGORIES]} defaultValue={doc?.category ?? "Règlement intérieur"} />
        <Select label="Pour" name="pole" required options={scopes} defaultValue={doc?.pole ?? scopes[0]?.value} />
      </div>
      <RichEditor name="html" initial={doc?.html} minHeight={240} placeholder="Texte du règlement…" />
      <FormMessage state={state} />
      <ModalActions onCancel={close}><SubmitButton>Publier</SubmitButton></ModalActions>
    </form>
  );
}

/* ---------- Matériel ---------- */

export function VehicleForm({ vehicle, scopes, ranks }: { vehicle?: MetroVehicle; scopes: Opt[]; ranks: Record<string, readonly string[]> }) {
  return (
    <Modal title={vehicle ? "Modifier le véhicule" : "Nouvelle accréditation"} width={560} triggerClass={triggerClass(!!vehicle)} trigger={trigger(!!vehicle, "Ajouter un véhicule")}>
      {(close) => <VehicleFields close={close} vehicle={vehicle} scopes={scopes} ranks={ranks} />}
    </Modal>
  );
}
function VehicleFields({ close, vehicle, scopes, ranks }: { close: () => void; vehicle?: MetroVehicle; scopes: Opt[]; ranks: Record<string, readonly string[]> }) {
  const [state, action] = useSaved(saveVehicle, close);
  const [pole, setPole] = useState<string>(vehicle?.pole ?? scopes[0]?.value ?? "all");
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={vehicle?.id ?? ""} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Modèle" name="model" required maxLength={80} defaultValue={vehicle?.model} placeholder="Ex. Riot, Buffalo STX banalisée" />
        <Select label="Catégorie" name="category" required options={[...VEHICLE_CATEGORIES]} defaultValue={vehicle?.category} />
        <Select label="Platoon" name="pole" required options={scopes} value={pole} onChange={(e) => setPole(e.target.value)} />
        <Select key={pole} label="Grade minimum" name="minRank" required options={[...(ranks[pole] ?? [])]} defaultValue={vehicle?.pole === pole ? vehicle.minRank : undefined} hint={pole === "all" ? "Grade Metro" : "Grade du Platoon"} />
      </div>
      <PhotoInput label={vehicle?.photo ? "Nouvelle photo (remplace l'actuelle)" : "Photo"} name="photo" max={1} side={900} />
      {vehicle?.photo && <Checkbox name="removePhoto" value="1" label="Retirer la photo actuelle" />}
      <Textarea label="Notes" name="notes" maxLength={500} defaultValue={vehicle?.notes} className="min-h-16" placeholder="Équipement, conditions d'utilisation…" />
      <FormMessage state={state} />
      <ModalActions onCancel={close}><SubmitButton>Enregistrer</SubmitButton></ModalActions>
    </form>
  );
}

export function OutfitForm({ outfit, scopes }: { outfit?: MetroOutfit; scopes: Opt[] }) {
  return (
    <Modal title={outfit ? "Modifier la tenue" : "Nouvelle tenue"} width={560} triggerClass={triggerClass(!!outfit)} trigger={trigger(!!outfit, "Ajouter une tenue")}>
      {(close) => <OutfitFields close={close} outfit={outfit} scopes={scopes} />}
    </Modal>
  );
}
function OutfitFields({ close, outfit, scopes }: { close: () => void; outfit?: MetroOutfit; scopes: Opt[] }) {
  const [state, action] = useSaved(saveOutfit, close);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={outfit?.id ?? ""} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Nom" name="name" required maxLength={80} defaultValue={outfit?.name} placeholder="Ex. Tenue d'intervention" />
        <Select label="Platoon" name="pole" required options={scopes} defaultValue={outfit?.pole ?? scopes[0]?.value} />
      </div>
      <Input label="Code de la tenue" name="code" required maxLength={200} defaultValue={outfit?.code} placeholder="Code à coller en jeu" />
      <PhotoInput label={outfit?.photo ? "Nouvelle photo (remplace l'actuelle)" : "Photo"} name="photo" max={1} side={900} />
      {outfit?.photo && <Checkbox name="removePhoto" value="1" label="Retirer la photo actuelle" />}
      <Textarea label="Notes" name="notes" maxLength={500} defaultValue={outfit?.notes} className="min-h-16" placeholder="Quand la porter, accessoires…" />
      <FormMessage state={state} />
      <ModalActions onCancel={close}><SubmitButton>Enregistrer</SubmitButton></ModalActions>
    </form>
  );
}
