import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquare, Printer } from "lucide-react";
import { directory, formatDateTime, listGroups, listStatements } from "@/lib/data";
import { DataTable } from "@/components/DataTable";
import { MetroTitle } from "../MetroTitle";
import { GroupCell, ViewStatement } from "./StatementRow";
import { RowDelete } from "../../registry/RowDelete";
import { EditStatement } from "../../registry/EditStatement";
import { removeEntry } from "../../registry/actions";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";

export const metadata: Metadata = { title: "Interrogatoires" };

export default async function InterrogationsPage() {
  const [all, groups, dir, me] = await Promise.all([listStatements(), listGroups(), directory(), requireMe()]);
  // Même droit que la page Interrogatoires des registres
  const canDelete = await can(me, "/police/registry/interrogations", "admin", isHighRank(me));
  const rows = all.filter((s) => s.kind === "Interrogatoire");
  const options = groups.map((g) => ({ id: g.id, name: g.name, color: g.color }));
  return (
    <>
      <MetroTitle icon={MessageSquare} title="Interrogatoires" count={rows.length} />
      <DataTable
        searchPlaceholder="Rechercher par individu, motif..."
        columns={[{ label: "Individu" }, { label: "Motif" }, { label: "Date" }, { label: "Groupe" }, { label: "", className: canDelete ? "w-36" : "w-28" }]}
        rows={rows.map((s) => {
          const who = dir.citizenName(s.citizenId);
          const g = groups.find((x) => x.id === s.groupId);
          return {
            id: s.id,
            agent: dir.agentName(s.agentId),
            search: `${who} ${s.summary} ${g?.name ?? ""}`,
            cells: [
              <span key="i" className="font-medium">{who}</span>,
              <span key="m" className="block max-w-[420px] truncate text-text-2" title={s.summary}>{s.summary}</span>,
              <span key="d" className="tabular whitespace-nowrap text-text-2">{formatDateTime(s.date)}</span>,
              <GroupCell key="g" statement={s.id} groupId={s.groupId} groups={options} />,
              <div key="v" className="flex justify-end gap-0.5">
                <ViewStatement title={`Interrogatoire de ${who}`} meta={`${formatDateTime(s.date)} · ${dir.agentName(s.agentId)}`} text={s.summary} />
                <Link href={`/police/registry/statements/${s.id}/imprimer?retour=/police/enquete/interrogatoires`} aria-label="Imprimer ou PDF" title="Imprimer ou PDF" className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                  <Printer aria-hidden className="size-4" />
                </Link>
                {(s.agentId === me.username || canDelete) && (
                  <EditStatement statement={{ id: s.id, role: s.role, summary: s.summary, qa: s.qa }} title={`Modifier l'interrogatoire de ${who}`} />
                )}
                {canDelete && <RowDelete action={removeEntry.bind(null, "statement", s.id)} label="cet interrogatoire" />}
              </div>,
            ],
          };
        })}
        empty="Aucun interrogatoire."
      />
    </>
  );
}
