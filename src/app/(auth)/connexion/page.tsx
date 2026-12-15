import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "../AuthForms";

export const metadata: Metadata = { title: "Connexion" };

export default function SignInPage({ searchParams }: PageProps<"/connexion">) {
  return (
    <>
      <h1 className="text-[20px] font-semibold tracking-[-0.01em]">Connexion</h1>
      <p className="mt-1 mb-6 text-[13.5px] text-text-2">Entrez votre identifiant et votre mot de passe.</p>
      <Suspense fallback={<SignInForm />}>
        <WithReturn searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function WithReturn({ searchParams }: Pick<PageProps<"/connexion">, "searchParams">) {
  const sp = await searchParams;
  return <SignInForm retour={typeof sp.retour === "string" ? sp.retour : undefined} />;
}
