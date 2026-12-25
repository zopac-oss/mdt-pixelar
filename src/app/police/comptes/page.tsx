import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { GRADES, listAccounts, RANK_ORDER } from "@/lib/accounts";
import { listAgents } from "@/lib/data";
import { getMe, isHighRank } from "@/lib/me";
import { Avatar, Badge, PageHeader, Panel } from "@/components/ui";
import { AccountForm } from "./AccountForm";

export const metadata: Metadata = { title: "Command Staff" };

export default async function CommandStaffPage() {
  const me = await getMe();
  if (!isHighRank(me)) {
    return (
      <>
        <PageHeader title="Command Staff" />
        <Panel>
          <p className="px-5 py-10 text-center text-[13.5px] text-text-2">Cette page est réservée au Command Staff et aux Lieutenants et plus.</p>
        </Panel>
      </>
    );
  }
  const [accounts, agents] = await Promise.all([listAccounts(), listAgents()]);
  const byId = new Map(agents.map((a) => [a.id, a]));
  const order = (g: string) => RANK_ORDER.indexOf(g);
  const rows = [...accounts].sort((a, b) => order(a.grade) - order(b.grade) || a.matricule.localeCompare(b.matricule, "fr", { numeric: true }));

  return (
    <>
      <PageHeader title="Command Staff" description="Créer les comptes et gérer chaque agent : grade, rôles, divisions, formations et encadrement." />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel title="Agents" action={<span className="tabular text-[12.5px] text-text-3">{accounts.length}</span>}>
          <ul className="divide-y divide-line">
            {rows.map((acc) => {
              const p = byId.get(acc.username)?.profile;
              const tags = [...(p?.roles ?? []), ...(p?.commands ?? []).map((d) => `Lead ${d}`)];
              const divisions = (p?.divisions ?? []).filter((d) => !p?.commands.includes(d));
              return (
                <li key={acc.username}>
                  <Link href={`/police/comptes/${acc.username}`} className="row-link flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3 sm:flex-nowrap">
                    <Avatar name={`${acc.firstName} ${acc.lastName}`} size={32} />
                    <span className="min-w-0 flex-1 max-sm:basis-[calc(100%-44px)]">
                      <span className="block text-[13.5px] font-medium">
                        {acc.matricule} | {acc.firstName} {acc.lastName}
                      </span>
                      <span className="block text-[12.5px] text-text-3 sm:truncate">
                        {acc.grade} · {acc.service}
                        {divisions.length ? ` · ${divisions.join(", ")}` : ""}
                      </span>
                      {tags.length > 0 && (
                        <span className="mt-1.5 flex flex-wrap gap-1">
                          {tags.map((t) => (
                            <Badge key={t} tone={t.startsWith("CO ") ? "warn" : "accent"}>{t}</Badge>
                          ))}
                        </span>
                      )}
                    </span>
                    {p?.suspended ? <Badge tone="danger">Suspendu</Badge> : !acc.passwordHash && <Badge tone="warn">Première connexion à faire</Badge>}
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-text-3 max-sm:hidden" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Nouveau compte">
          <AccountForm grades={GRADES} />
        </Panel>
      </div>
    </>
  );
}
