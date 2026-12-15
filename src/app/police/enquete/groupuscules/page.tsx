import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { directory, listGroups } from "@/lib/data";
import { getMe, isHighRank } from "@/lib/me";
import { DISTRICTS } from "@/components/CityMap";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { GroupForm } from "../GroupForms";
import { deleteGroup } from "../actions";

export const metadata: Metadata = { title: "Groupuscules" };

export default async function GroupsPage() {
  const [groups, dir, me] = await Promise.all([listGroups(), directory(), getMe()]);
  const zones = DISTRICTS.map((d) => d.name);
  return (
    <>
      <PageHeader title="Groupuscules" description={`${groups.length} groupuscule${groups.length > 1 ? "s" : ""}. Chaque fiche colore la carte de territoire.`} actions={<GroupForm zones={zones} />} />
      {!groups.length && (
        <Panel>
          <Empty>Aucun groupuscule. Cliquez sur « Nouveau groupuscule » pour commencer.</Empty>
        </Panel>
      )}
      <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {groups.map((g) => (
          <li key={g.id} className="rounded-[var(--radius-lg)] border border-line bg-panel">
            <div className="flex items-start gap-3 px-4 py-3.5">
              <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: g.color }} />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-[14.5px] font-semibold text-accent">{g.name}</h2>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge>{g.type ?? "Autre"}</Badge>
                  <Badge tone={g.status === "Démantelé" ? "neutral" : "ok"}>{g.status ?? "Actif"}</Badge>
                  {g.zone && <Badge>{g.zone}</Badge>}
                </div>
                {g.description && <p className="mt-2 text-[13px] text-text-2">{g.description}</p>}
                {g.aka && <p className="mt-2 inline-block rounded bg-raised px-1.5 py-0.5 text-[12px] text-text-2">aka {g.aka}</p>}
                <p className="mt-2 text-[12px] text-text-3">Créé par {dir.agentName(g.createdBy)}</p>
              </div>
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
          </li>
        ))}
      </ul>
    </>
  );
}
