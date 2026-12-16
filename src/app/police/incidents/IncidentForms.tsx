"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { Checkbox, FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { CitizenCombo } from "@/components/CitizenCombo";
import { addClaim, addInfo, addPerson, addVehicle, openIncident, type IncidentState } from "./actions";

function useResetOnOk(state: IncidentState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return ref;
}

export function OpenIncidentForm() {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<IncidentState, FormData>(openIncident, {});
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary">
        <Plus aria-hidden className="size-4" />
        Ouvrir un incident
      </button>
    );
  return (
    <form action={action} className="mb-6 w-full card p-5">
      <h2 className="mb-4 text-[14.5px] font-semibold">Nouvel incident</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Titre" name="title" required autoFocus placeholder="Ex. Braquage de la Fleeca" hint="La date est ajoutée toute seule." />
        <Input label="Lieu" name="location" required placeholder="Choisir ou écrire un lieu" list="incident-places" autoComplete="off" />
        <datalist id="incident-places">
          {PLACES.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </div>
      <div className="mt-4">
        <FormMessage state={state} />
      </div>
      <div className="mt-4 flex gap-2">
        <SubmitButton>Ouvrir l&apos;incident</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost h-10">Annuler</button>
      </div>
    </form>
  );
}

// Les personnes et les véhicules ont leurs propres blocs plus bas
const KINDS = ["Braqueur", "Otage", "Négociation", "Résumé", "Autre"];

/** Lieux courants proposés à la création (la saisie libre reste possible). */
const PLACES = [
  "Fleeca - Legion Square", "Fleeca - Alta", "Fleeca - Burton", "Fleeca - Rockford Hills", "Fleeca - Great Ocean Highway", "Fleeca - Harmony",
  "Pacific Standard", "Paleto Bank", "Vangelico - Rockford Hills", "Humane Labs", "Union Depository",
  "Supérette - Grove Street", "Supérette - Strawberry", "Supérette - Little Seoul", "Supérette - Mirror Park", "Supérette - Vinewood", "Supérette - Sandy Shores", "Supérette - Paleto Bay",
  "Ammu-Nation", "Bijouterie", "Legion Square", "Mission Row", "Vinewood", "Sandy Shores", "Paleto Bay", "Port de Los Santos", "Aéroport de Los Santos",
];

export function InfoForm({ incident }: { incident: string }) {
  const [state, action] = useActionState<IncidentState, FormData>(addInfo, {});
  const ref = useResetOnOk(state);
  return (
    <form ref={ref} action={action} className="space-y-3 border-b border-line p-5">
      <input type="hidden" name="incident" value={incident} />
      <div className="grid grid-cols-[1fr_96px] gap-3">
        <Select label="Type" name="kind" required defaultValue="" options={KINDS} />
        <Input label="Nombre" name="count" type="number" min={1} placeholder="—" />
      </div>
      <Textarea label="Information" name="text" required className="min-h-20" placeholder="Ex. 3 braqueurs armés, 2 otages au sous-sol, demandent un hélicoptère." />
      <div className="flex flex-wrap items-center gap-4">
        <Checkbox label="Épingler en information importante" name="pinned" />
        <span className="ml-auto"><SubmitButton>Ajouter</SubmitButton></span>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function PersonForm({ incident, citizens, total }: { incident: string; citizens: { id: string; name: string }[]; total: number }) {
  const [state, action] = useActionState<IncidentState, FormData>(addPerson, {});
  const ref = useResetOnOk(state);
  return (
    <form ref={ref} action={action} className="space-y-3 border-t border-line p-5">
      <input type="hidden" name="incident" value={incident} />
      <CitizenCombo
        label="Citoyen"
        name="citizen"
        citizens={citizens}
        placeholder={citizens.length ? "Tapez le nom du citoyen…" : total ? "Tous les citoyens sont ajoutés" : "Aucun citoyen recensé"}
      />
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <Select label="Rôle" name="role" required defaultValue="" options={["Suspect", "Complice", "Otage", "Victime", "Témoin"]} />
        </div>
        <SubmitButton>Ajouter</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function VehicleForm({ incident, citizens }: { incident: string; citizens: { id: string; name: string }[] }) {
  const [state, action] = useActionState<IncidentState, FormData>(addVehicle, {});
  const ref = useResetOnOk(state);
  return (
    <form ref={ref} action={action} className="grid gap-3 border-t border-line p-5 sm:grid-cols-2 lg:grid-cols-[140px_minmax(0,1fr)_120px_minmax(0,1fr)_auto] lg:items-end">
      <input type="hidden" name="incident" value={incident} />
      <Input label="Plaque" name="plate" required maxLength={9} placeholder="12ABC345" className="font-mono uppercase" />
      <Input label="Modèle" name="model" required placeholder="Ex. Sultan RS" />
      <Input label="Couleur" name="color" />
      <CitizenCombo label="Propriétaire" name="owner" citizens={citizens} placeholder="Nom du propriétaire (vide : inconnu)" />
      <SubmitButton>Ajouter</SubmitButton>
      <div className="sm:col-span-2 lg:col-span-5"><FormMessage state={state} /></div>
    </form>
  );
}

export function ClaimForm({ incident }: { incident: string }) {
  const [state, action] = useActionState<IncidentState, FormData>(addClaim, {});
  const ref = useResetOnOk(state);
  return (
    <form ref={ref} action={action} className="flex items-end gap-3 border-t border-line p-5">
      <input type="hidden" name="incident" value={incident} />
      <div className="flex-1">
        <Input label="Nouvelle revendication" name="text" required placeholder="Ex. Un véhicule sans traceur" />
      </div>
      <SubmitButton>Ajouter</SubmitButton>
      {state.error && <FormMessage state={state} />}
    </form>
  );
}
