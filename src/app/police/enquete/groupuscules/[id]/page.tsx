import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { X } from "lucide-react";
import { directory, fullName, listDrugs, listGroups } from "@/lib/data";
import { Avatar, Badge, BackLink, Panel } from "@/components/ui";
import { MemberForm } from "../../GroupForms";
import { removeMember } from "../../actions";

export const metadata: Metadata = { title: "Groupuscule" };

export default async function GroupPage({ params }: PageProps<"/police/enquete/groupuscules/[id]">) {
  const { id } = await params;
  const [groups, dir, drugs] = await Promise.all([listGroups(), directory(), listDrugs()]);
  const g = groups.find((x) => x.id === id);
  if (!g) notFound();
  const inGroup = new Set(g.members.map((m) => m.citizenId));
  const own = drugs.filter((d) => d.groupId === g.id);
  return (
    <div className="mx-auto max-w-[760px]">
      <BackLink href="/police/enquete/groupuscules">Groupuscules</BackLink>
      <h1 className="mb-5 flex flex-wrap items-center gap-2.5 text-[22px] font-semibold tracking-tight">
        <span aria-hidden className="size-3 rounded-full ring-1 ring-white/15" style={{ background: g.color }} />
        {g.name}
        {g.type && <Badge>{g.type}</Badge>}
        <Badge tone={g.status === "Démantelé" ? "neutral" : "ok"}>{g.status ?? "Actif"}</Badge>
      </h1>
      <div className="space-y-4">
        <Panel title="Membres">
          <div className="px-5 pb-5">
            <MemberForm group={g.id} citizens={dir.citizens.filter((c) => !inGroup.has(c.id)).map((c) => ({ id: c.id, name: fullName(c) }))} />
            {g.members.length > 0 && (
              <ul className="mt-3 divide-y divide-line rounded-[var(--radius)] border border-line">
                {g.members.map((m) => {
                  const c = dir.citizen(m.citizenId);
                  if (!c) return null;
                  return (
                    <li key={m.citizenId} className="flex items-center gap-3 px-3 py-2">
                      <Avatar name={fullName(c)} photo={c.photo} size={30} />
                      <Link href={`/police/citizens/${c.id}`} className="min-w-0 flex-1 truncate text-[13.5px] hover:underline">{fullName(c)}</Link>
                      <form action={removeMember}>
                        <input type="hidden" name="group" value={g.id} />
                        <input type="hidden" name="citizen" value={c.id} />
                        <button type="submit" aria-label={`Retirer ${fullName(c)}`} title="Retirer" className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                          <X aria-hidden className="size-3.5" />
                        </button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Panel>
        <Panel title="Territoire">
          <p className="px-5 pb-5">
            <Link href={`/police/enquete/positions?gang=${g.id}`} className="text-[13.5px] text-accent-ink hover:underline">Ouvrir la carte du territoire</Link>
          </p>
        </Panel>
        <Panel title="Drogues">
          {own.length ? (
            <ul className="flex flex-wrap gap-2 px-5 pb-5">
              {own.map((d) => <li key={d.id}><Badge>{d.name}</Badge></li>)}
            </ul>
          ) : (
            <p className="px-5 pb-5 text-[13px] text-text-3">Aucune drogue liée.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
