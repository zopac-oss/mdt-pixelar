"use client";

import { useActionState, useEffect, useRef } from "react";
import { Car, Pencil, UserPlus } from "lucide-react";
import { FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { Modal, ModalActions } from "@/components/Modal";
import { CitizenCombo } from "@/components/CitizenCombo";
import { addCompanyVehicle, addEmployee, updateCompany, type CompanyState } from "./actions";

type Opt = { id: string; name: string };

/** Ferme la fenêtre (et vide le formulaire) après un enregistrement réussi. */
function useDone(state: CompanyState, close: () => void, reset = true) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      if (reset) ref.current?.reset();
      close();
    }
  }, [state, close, reset]);
  return ref;
}

export function EditCompany({ id, values, sectors, citizens }: { id: string; values: Record<string, string>; sectors: string[]; citizens: Opt[] }) {
  return (
    <Modal title="Modifier l'entreprise" width={640} triggerClass="btn btn-ghost" trigger={<><Pencil aria-hidden className="size-4" /> Modifier</>}>
      {(close) => <EditFields id={id} values={values} sectors={sectors} citizens={citizens} close={close} />}
    </Modal>
  );
}
function EditFields({ id, values, sectors, citizens, close }: { id: string; values: Record<string, string>; sectors: string[]; citizens: Opt[]; close: () => void }) {
  const [state, action] = useActionState<CompanyState, FormData>(updateCompany.bind(null, id), {});
  const ref = useDone(state, close, false);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Nom" name="name" required defaultValue={values.name} />
        <Select label="Secteur" name="sector" required options={sectors} defaultValue={values.sector} />
        <Input label="Quartier" name="district" defaultValue={values.district} placeholder="Ex. Vinewood" />
        <Input label="Téléphone" name="phone" defaultValue={values.phone} placeholder="555-0000" />
      </div>
      <CitizenCombo label="Gérant" name="citizen" citizens={citizens} defaultId={values.citizen || undefined} />
      <Textarea label="Note" name="note" defaultValue={values.note} placeholder="Horaires, activité, remarques…" />
      <FormMessage state={state} />
      <ModalActions onCancel={close}>
        <SubmitButton>Enregistrer</SubmitButton>
      </ModalActions>
    </form>
  );
}

export function AddEmployee({ companyId, citizens }: { companyId: string; citizens: Opt[] }) {
  return (
    <Modal title="Ajouter un employé" subtitle="Un citoyen recensé, son poste et sa date d'embauche." width={560} trigger={<><UserPlus aria-hidden className="size-4" /> Ajouter un employé</>}>
      {(close) => <EmployeeFields companyId={companyId} citizens={citizens} close={close} />}
    </Modal>
  );
}
function EmployeeFields({ companyId, citizens, close }: { companyId: string; citizens: Opt[]; close: () => void }) {
  const [state, action] = useActionState<CompanyState, FormData>(addEmployee.bind(null, companyId), {});
  const ref = useDone(state, close);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <CitizenCombo label="Citoyen" name="citizen" citizens={citizens} required />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Poste" name="role" placeholder="Ex. Mécanicien, Serveur" />
        <Input label="Embauché le" name="since" type="date" />
      </div>
      <Textarea label="Note" name="note" placeholder="Horaires, remarques…" />
      <FormMessage state={state} />
      <ModalActions onCancel={close}>
        <SubmitButton>Ajouter</SubmitButton>
      </ModalActions>
    </form>
  );
}

export function AddVehicle({ companyId, citizens, known, statuses }: { companyId: string; citizens: Opt[]; known: { plate: string; label: string }[]; statuses: string[] }) {
  return (
    <Modal title="Ajouter un véhicule" subtitle="Une plaque déjà au registre des véhicules est rattachée telle quelle." width={600} trigger={<><Car aria-hidden className="size-4" /> Ajouter un véhicule</>}>
      {(close) => <VehicleFields companyId={companyId} citizens={citizens} known={known} statuses={statuses} close={close} />}
    </Modal>
  );
}
function VehicleFields({ companyId, citizens, known, statuses, close }: { companyId: string; citizens: Opt[]; known: { plate: string; label: string }[]; statuses: string[]; close: () => void }) {
  const [state, action] = useActionState<CompanyState, FormData>(addCompanyVehicle.bind(null, companyId), {});
  const ref = useDone(state, close);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Plaque" name="plate" required list="company-plates" autoComplete="off" placeholder="Ex. 12ABC345" hint="Les plaques du registre sont proposées." />
        <datalist id="company-plates">
          {known.map((k) => <option key={k.plate} value={k.plate}>{k.label}</option>)}
        </datalist>
        <Input label="Modèle" name="model" placeholder="Ex. Speedo (vide si déjà au registre)" />
        <Input label="Couleur" name="color" placeholder="Ex. Blanc" />
        <Select label="Statut" name="status" allowEmpty placeholder="Inchangé / En règle" options={statuses} />
      </div>
      <CitizenCombo label="Conducteur attitré" name="driver" citizens={citizens} />
      <FormMessage state={state} />
      <ModalActions onCancel={close}>
        <SubmitButton>Ajouter</SubmitButton>
      </ModalActions>
    </form>
  );
}
