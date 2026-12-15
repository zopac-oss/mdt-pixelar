"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { Citizen } from "@/lib/data/types";
import { Checkbox, FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { saveCitizen, type CitizenState } from "./actions";

export function CitizenForm({ citizen, licenses }: { citizen?: Citizen; licenses: string[] }) {
  const [state, action] = useActionState<CitizenState, FormData>(saveCitizen, {});
  const v = state.values;
  const val = (k: string, fallback?: string | number) => v?.[k] ?? (fallback === undefined ? "" : String(fallback));
  const lic = (label: string) => {
    const l = citizen?.licenses.find((x) => x.label === label);
    return l ? (l.valid ? "Valide" : "Suspendue") : "";
  };

  return (
    <form action={action} className="space-y-5">
      {citizen && <input type="hidden" name="id" value={citizen.id} />}
      <section className="rounded-[var(--radius-lg)] border border-line bg-panel p-5">
        <h2 className="mb-4 text-[14.5px] font-semibold">Identité</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Input label="Prénom" name="firstName" required defaultValue={val("firstName", citizen?.firstName)} autoFocus={!citizen} />
          <Input label="Nom" name="lastName" required defaultValue={val("lastName", citizen?.lastName)} />
          <Input label="Date de naissance" name="birthDate" type="date" required defaultValue={val("birthDate", citizen?.birthDate)} />
          <Select label="Sexe" name="sex" required defaultValue={val("sex", citizen?.sex)} options={["Homme", "Femme"]} />
          <Input label="Taille (cm)" name="height" type="number" min={100} max={250} defaultValue={val("height", citizen?.height)} />
          <Input label="Poids (kg)" name="weight" type="number" min={30} max={300} defaultValue={val("weight", citizen?.weight)} />
          <Input label="Téléphone" name="phone" defaultValue={val("phone", citizen?.phone)} placeholder="555-0000" />
          <Input label="Emploi" name="job" defaultValue={val("job", citizen?.job)} />
          <Input label="Adresse" name="address" defaultValue={val("address", citizen?.address)} />
        </div>
      </section>

      <section className="rounded-[var(--radius-lg)] border border-line bg-panel p-5">
        <h2 className="mb-4 text-[14.5px] font-semibold">Licences</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {licenses.map((l, i) => (
            <Select key={l} label={l} name={`license${i}`} allowEmpty placeholder="Aucun" defaultValue={val(`license${i}`, lic(l))} options={["Valide", "Suspendue"]} />
          ))}
        </div>
      </section>

      <section className="rounded-[var(--radius-lg)] border border-line bg-panel p-5">
        <h2 className="mb-4 text-[14.5px] font-semibold">Notes</h2>
        <Textarea label="Notes sur le citoyen" name="notes" defaultValue={val("notes", citizen?.notes)} placeholder="Signes distinctifs, habitudes, informations utiles…" />
        <div className="mt-4">
          <Checkbox label="Individu dangereux" name="dangerous" defaultChecked={v ? v.dangerous === "on" : !!citizen?.dangerous} />
        </div>
      </section>

      <FormMessage state={state} />
      <div className="flex gap-2">
        <SubmitButton>{citizen ? "Enregistrer" : "Recenser le citoyen"}</SubmitButton>
        <Link href={citizen ? `/police/citizens/${citizen.id}` : "/police/citizens"} className="btn btn-ghost h-10">
          Annuler
        </Link>
      </div>
    </form>
  );
}
