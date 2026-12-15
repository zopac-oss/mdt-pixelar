import type { Metadata } from "next";
import Link from "next/link";
import { Map as MapIcon, Trash2, X } from "lucide-react";
import { directory, fullName, listGroupPlaces, listGroups } from "@/lib/data";
import { getMe, isHighRank } from "@/lib/me";
import { DISTRICTS } from "@/components/CityMap";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { GroupForm, MemberForm } from "../GroupForms";
import { deleteGroup, removeMember } from "../actions";

export const metadata: Metadata = { title: "Groupuscules" };

export default async function GroupsPage() {
  const [groups, places, dir, me] = await Promise.all([listGroups(), listGroupPlaces(), directory(), getMe()]);
  const zones = DISTRICTS.map((d) => d.name);
  return (
    <>
      <PageHeader
        title="Groupuscules"
        description="Chaque fiche alimente la carte des groupuscules et la carte de territoire."
        actions={
          <Link href="/police/enquete/positions" className="btn btn-ghost">
            <MapIcon aria-hidden className="size-4" />
            Carte des groupuscules
          </Link>
        }
      />
      <div className="mb-6 flex">
        <GroupForm zones={zones} />
      </div>
      {!groups.length && (
        <Panel>
          <Empty>Aucun groupuscule. Cliquez sur « Créer une fiche » pour commencer.</Empty>
        </Panel>
      )}
      <ul className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {groups.map((g) => {
          const count = places.filter((p) => p.groupId === g.id).length;
          const taken = new Set(g.members.map((m) => m.citizenId));
          return (
            <li key={g.id} className="flex flex-col rounded-[var(--radius-lg)] border border-line bg-panel">
              <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
                <span className="size-3 rounded-full" style={{ background: g.color }} />
                <h2 className="flex-1 text-[15px] font-semibold">{g.name}</h2>
                <Badge tone={g.danger === "Élevé" ? "danger" : g.danger === "Moyen" ? "warn" : "neutral"}>Danger {g.danger.toLowerCase()}</Badge>
                <GroupForm group={g} zones={zones} />
                {isHighRank(me) && (
                  <form action={deleteGroup}>
                    <input type="hidden" name="group" value={g.id} />
                    <button type="submit" className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-danger" aria-label={`Supprimer ${g.name}`} title="Supprimer">
                      <Trash2 aria-hidden className="size-4" />
                    </button>
                  </form>
                )}
              </div>
              <dl className="divide-y divide-line px-5 text-[13.5px]">
                <div className="flex justify-between gap-4 py-2.5"><dt className="text-text-3">Quartier</dt><dd>{g.zone ?? "—"}</dd></div>
                <div className="flex justify-between gap-4 py-2.5"><dt className="text-text-3">Activité</dt><dd className="text-right">{g.activity || "—"}</dd></div>
                <div className="flex justify-between gap-4 py-2.5"><dt className="text-text-3">Drogues</dt><dd className="text-right">{g.drugs.join(", ") || "—"}</dd></div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-text-3">Lieux repérés</dt>
                  <dd><Link href="/police/enquete/positions" className="underline-offset-4 hover:underline">{count} sur la carte</Link></dd>
                </div>
              </dl>
              <div className="mt-auto border-t border-line px-5 py-3.5">
                <p className="mb-2 text-[12.5px] text-text-3">Membres identifiés</p>
                {g.members.length ? (
                  <ul className="flex flex-wrap gap-2">
                    {g.members.map((m) => (
                      <li key={m.citizenId} className="inline-flex h-7 items-center rounded-md bg-raised text-[13px]">
                        <Link href={`/police/citizens/${m.citizenId}`} className="px-2.5 hover:underline">
                          {dir.citizenName(m.citizenId)} <span className="text-text-3">· {m.rank}</span>
                        </Link>
                        <form action={removeMember}>
                          <input type="hidden" name="group" value={g.id} />
                          <input type="hidden" name="citizen" value={m.citizenId} />
                          <button type="submit" className="grid h-7 w-6 place-items-center text-text-3 hover:text-text" aria-label={`Retirer ${dir.citizenName(m.citizenId)}`}>
                            <X aria-hidden className="size-3.5" />
                          </button>
                        </form>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[13px] text-text-3">Aucun membre identifié.</p>
                )}
                <MemberForm group={g.id} citizens={dir.citizens.filter((c) => !taken.has(c.id)).map((c) => ({ id: c.id, name: fullName(c) }))} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
