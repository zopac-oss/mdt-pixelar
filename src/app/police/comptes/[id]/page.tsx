import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatAccountDate, findAccount, GRADES } from "@/lib/accounts";
import { formatDate } from "@/lib/data";
import { getMe, isHighRank } from "@/lib/me";
import { get } from "@/lib/store";
import { DIVISIONS, emptyProfile, MENTORING, ROLES, TRAININGS, type AgentProfile } from "@/lib/unit";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { AgentEditor } from "../AgentEditor";
import { removeAccount, resetAccountPassword } from "../actions";

export const metadata: Metadata = { title: "Gérer un agent" };

export default async function ManageAgentPage({ params }: PageProps<"/police/comptes/[id]">) {
  const { id } = await params;
  const me = await getMe();
  if (!isHighRank(me)) notFound();
  const [acc, profile] = await Promise.all([findAccount(id), get<AgentProfile>("agent", id)]);
  if (!acc) notFound();
  const p = profile ?? emptyProfile(id);
  const self = acc.username === me!.username;
  const history = [...(p.history ?? [])].reverse().slice(0, 30);

  return (
    <>
      <Link href="/police/comptes" className="mb-3 inline-flex text-[13px] text-text-3 transition-colors hover:text-text-2">← Command Staff</Link>
      <PageHeader
        title={`${acc.matricule} | ${acc.firstName} ${acc.lastName}`}
        description={<>Identifiant <span className="font-mono">{acc.username}</span> · compte créé le {formatAccountDate(acc.createdAt)}</>}
        actions={acc.passwordHash ? <Badge tone="ok">Actif</Badge> : <Badge tone="warn">Première connexion à faire</Badge>}
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <AgentEditor
          account={{ username: acc.username, firstName: acc.firstName, lastName: acc.lastName, matricule: acc.matricule, grade: acc.grade, service: acc.service }}
          profile={p}
          lists={{ grades: GRADES, roles: ROLES, divisions: DIVISIONS, trainings: TRAININGS, mentoring: MENTORING }}
          self={self}
        />
        <div className="space-y-5">
          {!self && (
            <Panel title="Compte">
              <div className="space-y-2 p-5">
                {acc.passwordHash && (
                  <form action={resetAccountPassword}>
                    <input type="hidden" name="username" value={acc.username} />
                    <button type="submit" className="btn btn-ghost w-full justify-center">Réinitialiser le mot de passe</button>
                  </form>
                )}
                <form action={removeAccount}>
                  <input type="hidden" name="username" value={acc.username} />
                  <button type="submit" className="btn btn-ghost w-full justify-center text-danger">Supprimer le compte</button>
                </form>
                <p className="pt-1 text-[12.5px] text-text-3">Après une réinitialisation, l&apos;agent choisit un nouveau mot de passe à sa prochaine connexion.</p>
              </div>
            </Panel>
          )}
          <Panel title="Historique">
            {history.length ? (
              <ol className="divide-y divide-line">
                {history.map((h, i) => (
                  <li key={i} className="px-5 py-2.5 text-[13px]">
                    {h.text}
                    <span className="block text-[12px] text-text-3">{formatDate(h.at)} · par {h.by}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="px-5 py-6 text-center text-[13px] text-text-3">Aucun changement enregistré.</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
