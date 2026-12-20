import type { Metadata } from "next";
import Link from "next/link";
import { Trash2, TriangleAlert } from "lucide-react";
import { directory, listGroups } from "@/lib/data";
import { Badge, Empty, Panel } from "@/components/ui";
import { GroupForm } from "../GroupForms";
import { deleteGroup } from "../actions";
import { MetroTitle } from "../MetroTitle";
import { requireMe } from "@/lib/me";
import { leadsPoleC, metroAccess } from "../access";
import { ConfirmSubmit } from "@/components/ConfirmAction";

export const metadata: Metadata = { title: "Groupuscules" };

export default async function GroupsPage() {
  const [groups, dir, me] = await Promise.all([listGroups(), directory(), requireMe()]);
  const canDelete = leadsPoleC(await metroAccess(me));
  return (
    <>
      <MetroTitle icon={TriangleAlert} tone="danger" title="Groupuscules" count={groups.length} actions={<GroupForm />} />
      {!groups.length && (
        <Panel>
          <Empty>Aucun groupuscule.</Empty>
        </Panel>
      )}
      <ul className="grid gap-3 lg:grid-cols-2">
        {groups.map((g) => (
          <li key={g.id} className="card flex items-start gap-3 px-4 py-3.5">
            <span aria-hidden className="mt-1.5 size-3 shrink-0 rounded-full ring-1 ring-white/15" style={{ background: g.color }} />
            <div className="min-w-0 flex-1">
              <Link href={`/police/enquete/groupuscules/${g.id}`} className="text-[14.5px] font-semibold text-accent-ink hover:underline">{g.name}</Link>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {g.type && <Badge>{g.type}</Badge>}
                <Badge tone={g.status === "Démantelé" ? "neutral" : "ok"}>{g.status ?? "Actif"}</Badge>
              </div>
              {g.description && <p className="mt-2 text-[13px] text-text-2">{g.description}</p>}
              {g.aka && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {g.aka.split(",").map((a) => (
                    <span key={a} className="rounded bg-raised px-1.5 py-0.5 text-[12px] text-text-2">aka {a.trim()}</span>
                  ))}
                </div>
              )}
              {g.createdBy && <p className="mt-2 text-[12px] text-text-3">Créé par {dir.agentName(g.createdBy)}</p>}
            </div>
            <GroupForm group={g} />
            {canDelete && (
              <form action={deleteGroup}>
                <input type="hidden" name="group" value={g.id} />
                <ConfirmSubmit ask={`Supprimer ${g.name} et ses zones ? Une copie reste dans le journal.`} label={`Supprimer ${g.name}`} className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-danger">
                  <Trash2 aria-hidden className="size-4" />
                </ConfirmSubmit>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
