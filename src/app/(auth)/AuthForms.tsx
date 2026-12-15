"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp, type FormState } from "./actions";
import { Input, Select, SubmitButton } from "@/components/form";

function ErrorBox({ state }: { state: FormState }) {
  if (!state.error) return null;
  return (
    <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-[13px] text-text">
      {state.error}
    </p>
  );
}

export function SignInForm({ retour }: { retour?: string }) {
  const [state, action] = useActionState(signIn, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="retour" value={retour ?? ""} />
      <Input label="Identifiant" name="username" autoComplete="username" required defaultValue={state.fields?.username} autoFocus />
      <Input label="Mot de passe" name="password" type="password" autoComplete="current-password" required />
      <ErrorBox state={state} />
      <SubmitButton className="w-full justify-center">Se connecter</SubmitButton>
      <p className="text-center text-[13px] text-text-2">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className="text-accent-ink underline-offset-4 hover:underline">
          Créer un compte
        </Link>
      </p>
    </form>
  );
}

export const GRADES = [
  "Rookie",
  "Officier I",
  "Officier II",
  "Officier III",
  "Sergent",
  "Lieutenant",
  "Capitaine",
  "Commandant",
  "Deputy",
  "Sheriff adjoint",
  "Sheriff",
];

export function SignUpForm() {
  const [state, action] = useActionState(signUp, {});
  const f = state.fields ?? {};
  return (
    <form action={action} className="space-y-4">
      <Input label="Identifiant" name="username" autoComplete="username" required defaultValue={f.username} hint="Sert à vous connecter. Lettres, chiffres, point ou tiret." autoFocus />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Prénom RP" name="firstName" required defaultValue={f.firstName} />
        <Input label="Nom RP" name="lastName" required defaultValue={f.lastName} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Input label="Matricule" name="matricule" required defaultValue={f.matricule} />
        <Select label="Service" name="service" required defaultValue={f.service ?? ""} options={["LSPD", "BCSO"]} />
        <Select label="Grade" name="grade" required defaultValue={f.grade ?? ""} options={GRADES} />
      </div>
      <Input label="Mot de passe" name="password" type="password" autoComplete="new-password" required minLength={8} hint="8 caractères minimum." />
      <Input label="Confirmer le mot de passe" name="confirm" type="password" autoComplete="new-password" required />
      <ErrorBox state={state} />
      <SubmitButton className="w-full justify-center">Créer mon compte</SubmitButton>
      <p className="text-center text-[13px] text-text-2">
        Déjà un compte ?{" "}
        <Link href="/connexion" className="text-accent-ink underline-offset-4 hover:underline">
          Se connecter
        </Link>
      </p>
    </form>
  );
}
