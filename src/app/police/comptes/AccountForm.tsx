"use client";

import { useActionState, useEffect, useRef } from "react";
import { addAccount } from "./actions";
import { Input, Select, SubmitButton } from "@/components/form";
import { ErrorBox } from "@/app/(auth)/AuthForms";

export function AccountForm({ grades, bare }: { grades: string[]; /** Sans marge (dans une fenêtre). */ bare?: boolean }) {
  const [state, action] = useActionState(addAccount, {});
  const ref = useRef<HTMLFormElement>(null);
  const f = state.fields ?? {};
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className={bare ? "space-y-4" : "space-y-4 p-5"}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Identifiant" name="username" required defaultValue={f.username} hint="Sert à se connecter. Souvent le matricule." />
        <Input label="Matricule" name="matricule" required defaultValue={f.matricule} />
        <Input label="Prénom RP" name="firstName" required defaultValue={f.firstName} />
        <Input label="Nom RP" name="lastName" required defaultValue={f.lastName} />
        <Select label="Grade" name="grade" required defaultValue={f.grade ?? (grades.length === 1 ? grades[0] : "")} options={grades} />
        <Select label="Service" name="service" required defaultValue={f.service ?? ""} options={["LSPD", "BCSO"]} />
      </div>
      <ErrorBox state={state} />
      {state.ok && (
        <p role="status" className="rounded-md bg-ok-soft px-3 py-2 text-[13px] text-text">
          {state.ok}
        </p>
      )}
      <SubmitButton>Créer le compte</SubmitButton>
      <p className="text-[12.5px] text-text-3">Pas de mot de passe à donner : l&apos;agent le choisit lui-même à sa première connexion.</p>
    </form>
  );
}
