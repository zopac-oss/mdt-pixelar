import type { Metadata } from "next";
import { MessageSquare } from "lucide-react";
import { directory, formatDateTime, listGroups, listStatements } from "@/lib/data";
import { DataTable } from "@/components/DataTable";
import { MetroTitle } from "../MetroTitle";
import { GroupCell, ViewStatement } from "./StatementRow";

export const metadata: Metadata = { title: "Interrogatoires" };

export default async function InterrogationsPage() {
  const [all, groups, dir] = await Promise.all([listStatements(), listGroups(), directory()]);
  const rows = all.filter((s) => s.kind === "Interrogatoire");
  const options = groups.map((g) => ({ id: g.id, name: g.name, color: g.color }));
  return (
    <>
      <MetroTitle icon={MessageSquare} title="Interrogatoires" count={rows.length} />
      <DataTable
        searchPlaceholder="Rechercher par individu, motif..."
        columns={[{ label: "Individu" }, { label: "Motif" }, { label: "Date" }, { label: "Groupe" }, { label: "", className: "w-12" }]}
        rows={rows.map((s) => {
          const who = dir.citizenName(s.citizenId);
          const g = groups.find((x) => x.id === s.groupId);
          return {
            id: s.id,
            search: `${who} ${s.summary} ${g?.name ?? ""}`,
            cells: [
              <span key="i" className="font-medium">{who}</span>,
              <span key="m" className="block max-w-[420px] truncate text-text-2" title={s.summary}>{s.summary}</span>,
              <span key="d" className="tabular whitespace-nowrap text-text-2">{formatDateTime(s.date)}</span>,
              <GroupCell key="g" statement={s.id} groupId={s.groupId} groups={options} />,
              <ViewStatement key="v" title={`Interrogatoire de ${who}`} meta={`${formatDateTime(s.date)} · ${dir.agentName(s.agentId)}`} text={s.summary} />,
            ],
          };
        })}
        empty="Aucun interrogatoire."
      />
    </>
  );
}
