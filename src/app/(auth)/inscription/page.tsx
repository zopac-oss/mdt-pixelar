import type { Metadata } from "next";
import { SignUpForm } from "../AuthForms";

export const metadata: Metadata = { title: "Créer un compte" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-[20px] font-semibold tracking-[-0.01em]">Créer un compte</h1>
      <p className="mt-1 mb-6 text-[13.5px] text-text-2">
        Votre compte est enregistré dans ce navigateur. Utilisez votre nom RP.
      </p>
      <SignUpForm />
    </>
  );
}
