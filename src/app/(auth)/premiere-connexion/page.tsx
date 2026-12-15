import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { readSetup } from "@/lib/auth";
import { findAccount } from "@/lib/accounts";
import { ChoosePasswordForm } from "../AuthForms";

export const metadata: Metadata = { title: "Première connexion" };

export default function FirstLoginPage() {
  return (
    <Suspense fallback={<p className="text-[13.5px] text-text-3">Un instant…</p>}>
      <FirstLogin />
    </Suspense>
  );
}

async function FirstLogin() {
  const setup = await readSetup();
  const account = setup ? await findAccount(setup.username) : null;
  if (!account || account.passwordHash) {
    return (
      <>
        <h1 className="text-[20px] font-semibold tracking-[-0.01em]">Première connexion</h1>
        <p className="mt-1 mb-6 text-[13.5px] text-text-2">Le délai est dépassé. Entrez à nouveau votre identifiant.</p>
        <Link href="/connexion" className="btn btn-primary h-10 w-full justify-center">Retour à la connexion</Link>
      </>
    );
  }
  return (
    <>
      <h1 className="text-[20px] font-semibold tracking-[-0.01em]">
        Bienvenue, {account.firstName} {account.lastName}
      </h1>
      <p className="mt-1 mb-6 text-[13.5px] text-text-2">
        {account.matricule} · {account.grade} · {account.service}. Choisissez votre mot de passe : il vous servira à chaque connexion.
      </p>
      <ChoosePasswordForm />
    </>
  );
}
