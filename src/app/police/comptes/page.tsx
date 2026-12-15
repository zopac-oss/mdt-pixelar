import type { Metadata } from "next";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { canManageAccounts, formatAccountDate, GRADES, listAccounts } from "@/lib/accounts";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { AccountForm } from "./AccountForm";
import { removeAccount, resetAccountPassword } from "./actions";
import Loading from "../loading";

export const metadata: Metadata = { title: "Comptes" };

export default function AccountsPage() {
  return (
    <>
      <PageHeader title="Comptes" description="Créer les comptes des agents. Réservé aux Lieutenants et plus." />
      <Suspense fallback={<Loading />}>
        <Accounts />
      </Suspense>
    </>
  );
}

async function Accounts() {
  const me = await getSession();
  if (!canManageAccounts(me?.grade)) {
    return (
      <Panel>
        <p className="px-5 py-10 text-center text-[13.5px] text-text-2">Cette page est réservée aux Lieutenants et plus.</p>
      </Panel>
    );
  }
  const accounts = await listAccounts();
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
      <Panel title="Agents" action={<span className="tabular text-[12.5px] text-text-3">{accounts.length}</span>}>
        <ul className="divide-y divide-line">
          {accounts.map((a) => (
            <li key={a.username} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-medium">
                  {a.matricule} | {a.firstName} {a.lastName}
                </span>
                <span className="block text-[12.5px] text-text-3">
                  {a.grade} · {a.service} · identifiant <span className="font-mono">{a.username}</span> · créé le {formatAccountDate(a.createdAt)}
                </span>
              </span>
              {a.passwordHash ? <Badge tone="ok">Actif</Badge> : <Badge tone="warn">Première connexion à faire</Badge>}
              {a.username !== me!.username && (
                <span className="flex gap-1.5">
                  {a.passwordHash && (
                    <form action={resetAccountPassword}>
                      <input type="hidden" name="username" value={a.username} />
                      <button type="submit" className="btn btn-ghost h-8 px-2.5 text-[12.5px]" title="L'agent choisira un nouveau mot de passe à sa prochaine connexion">
                        Réinitialiser le mot de passe
                      </button>
                    </form>
                  )}
                  <form action={removeAccount}>
                    <input type="hidden" name="username" value={a.username} />
                    <button type="submit" className="btn btn-ghost h-8 px-2.5 text-[12.5px] text-danger">
                      Supprimer
                    </button>
                  </form>
                </span>
              )}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Nouveau compte">
        <AccountForm grades={GRADES} />
      </Panel>
    </div>
  );
}
