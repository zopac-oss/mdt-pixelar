"use client";

import { useActionState } from "react";
import { choosePassword, signIn, type FormState } from "./actions";
import { Input, SubmitButton } from "@/components/form";

export function ErrorBox({ state }: { state: FormState }) {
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
      <Input
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="current-password"
        hint="Première connexion ? Laissez vide, vous choisirez votre mot de passe juste après."
      />
      <ErrorBox state={state} />
      <SubmitButton className="w-full justify-center">Se connecter</SubmitButton>
      <p className="text-center text-[13px] text-text-3">Pas de compte ? Demandez-le à un Lieutenant ou plus.</p>
    </form>
  );
}

export function ChoosePasswordForm() {
  const [state, action] = useActionState(choosePassword, {});
  return (
    <form action={action} className="space-y-4">
      <Input label="Nouveau mot de passe" name="password" type="password" autoComplete="new-password" required minLength={8} hint="8 caractères minimum." autoFocus />
      <Input label="Confirmer le mot de passe" name="confirm" type="password" autoComplete="new-password" required />
      <ErrorBox state={state} />
      <SubmitButton className="w-full justify-center">Enregistrer et entrer</SubmitButton>
    </form>
  );
}
