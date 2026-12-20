"use client";

import { useActionState, useEffect, useRef } from "react";
import { Plus } from "lucide-react";
import { Checkbox, FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { CitizenCombo } from "@/components/CitizenCombo";
import { Modal } from "@/components/Modal";
import { addClaim, addInfo, addPerson, addVehicle, addWounded, openIncident, type IncidentState } from "./actions";

function useResetOnOk(state: IncidentState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return ref;
}

export function OpenIncidentForm() {
  return (
    <Modal trigger={<><Plus aria-hidden className="size-4" />Ouvrir un incident</>} title="Nouvel incident" width={560}>
      {(close) => <OpenIncidentBody onClose={close} />}
    </Modal>
  );
}

export function OpenIncidentBody({ onClose, gangs }: { onClose: () => void; /** Avec la liste des gangs : ouverture d'un dossier fusillade. */ gangs?: { id: string; label: string }[] }) {
  const [state, action] = useActionState<IncidentState, FormData>(openIncident, {});
  return (
    <form action={action}>
      {gangs ? (
        <>
          <input type="hidden" name="kind" value="Fusillade" />
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3].map((n) => (
              <Select key={n} label={n === 3 ? "Autre gang (facultatif)" : `Gang ${n}`} name="gang" defaultValue="" allowEmpty placeholder={gangs.length ? "Non identifié" : "Aucun groupe actif"} options={gangs.map((g) => ({ value: g.id, label: g.label }))} />
            ))}
            <Input label="Lieu" name="location" required placeholder="Ex. Grove Street" />
          </div>
          <div className="mt-4">
            <Input label="Précision (facultatif)" name="title" placeholder="Ex. Échange de tirs devant le Ltd" hint="Le titre devient « Fusillade Gang 1 vs Gang 2 », daté tout seul." />
          </div>
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Titre" name="title" required autoFocus placeholder="Ex. Braquage de la Fleeca" hint="La date est ajoutée toute seule." />
          <Input label="Lieu" name="location" required placeholder="Ex. Legion Square" />
        </div>
      )}
      <div className="mt-4">
        <FormMessage state={state} />
      </div>
      <div className="mt-4 flex gap-2">
        <SubmitButton>{gangs ? "Ouvrir le dossier" : <>Ouvrir l&apos;incident</>}</SubmitButton>
        <button type="button" onClick={onClose} className="btn btn-ghost h-10">Annuler</button>
      </div>
    </form>
  );
}

// Les personnes et les véhicules ont leurs propres blocs plus bas
const KINDS = ["Braqueur", "Otage", "Négociation", "Résumé", "Autre"];

export function InfoForm({ incident }: { incident: string }) {
  const [state, action] = useActionState<IncidentState, FormData>(addInfo, {});
  const ref = useResetOnOk(state);
  return (
    <form ref={ref} action={action} className="card space-y-2.5 p-3.5">
      <input type="hidden" name="incident" value={incident} />
      <div className="grid grid-cols-[1fr_96px] gap-3">
        <Select label="Type" name="kind" defaultValue="" allowEmpty options={KINDS} />
        <Input label="Nombre" name="count" type="number" min={1} placeholder="—" />
      </div>
      <Textarea label="Information" name="text" className="min-h-14" placeholder="Ex. 3 braqueurs armés, 2 otages au sous-sol, demandent un hélicoptère." />
      <div className="flex flex-wrap items-center gap-4">
        <Checkbox label="Information importante" name="pinned" />
        <span className="ml-auto"><SubmitButton>Ajouter</SubmitButton></span>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function PersonForm({ incident, citizens, total, groups }: { incident: string; citizens: { id: string; name: string }[]; total: number; /** Gangs de l'incident, pour l'appartenance. */ groups?: { id: string; name: string }[] }) {
  const [state, action] = useActionState<IncidentState, FormData>(addPerson, {});
  const ref = useResetOnOk(state);
  return (
    <form ref={ref} action={action} className="space-y-3 border-t border-line p-4">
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
        {!!groups?.length && (
          <div className="flex-1">
            <Select label="Appartenance" name="group" defaultValue="" allowEmpty placeholder="Inconnue" options={groups.map((g) => ({ value: g.id, label: g.name }))} />
          </div>
        )}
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
    <form ref={ref} action={action} className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 lg:grid-cols-[140px_minmax(0,1fr)_120px_minmax(0,1fr)_auto] lg:items-end">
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
    <form ref={ref} action={action} className="flex flex-wrap items-end gap-3 pt-1">
      <input type="hidden" name="incident" value={incident} />
      <div className="min-w-48 flex-1">
        <Input label="Nouvelle revendication" name="text" required placeholder="Ex. Un véhicule sans traceur" />
      </div>
      <div className="w-32">
        <Input label="Otages en échange" name="hostages" type="number" min={0} max={99} placeholder="0" />
      </div>
      <SubmitButton>Ajouter</SubmitButton>
      {state.error && <div className="basis-full"><FormMessage state={state} /></div>}
    </form>
  );
}

/** Dossier fusillade : un blessé, où il se trouve, son état et l'agent qui reste avec lui. */
export function WoundedForm({ incident, citizens, agents }: { incident: string; citizens: { id: string; name: string }[]; agents: { id: string; name: string }[] }) {
  const [state, action] = useActionState<IncidentState, FormData>(addWounded, {});
  const ref = useResetOnOk(state);
  return (
    <form ref={ref} action={action} className="grid gap-3 border-t border-line p-4 sm:grid-cols-2">
      <input type="hidden" name="incident" value={incident} />
      <CitizenCombo label="Blessé" name="citizen" freeName="name" citizens={citizens} placeholder="Nom, ou description (ex. homme en noir)" />
      <Input label="Emplacement" name="location" required placeholder="Ex. Derrière le Ltd, côté parking" />
      <Select label="État" name="state" required defaultValue="Grave" options={["Léger", "Grave", "Critique", "Décédé"]} />
      <Select label="Agent désigné" name="agent" defaultValue="" allowEmpty placeholder="Aucun" options={agents.map((a) => ({ value: a.id, label: a.name }))} />
      <div className="flex items-center gap-3 sm:col-span-2">
        <div className="min-w-0 flex-1"><FormMessage state={state} /></div>
        <SubmitButton>Ajouter le blessé</SubmitButton>
      </div>
    </form>
  );
}
