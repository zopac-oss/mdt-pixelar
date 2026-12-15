import { formatDateTime, fullName, getAgent, getCitizen, listStatements } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { NoticeButton } from "@/components/NoticeButton";
import { CitizenLink } from "./_cells";

type Kind = "Plainte" | "Déposition" | "Interrogatoire";

export function StatementRegister({ kind, title, description, action }: { kind: Kind; title: string; description: string; action: string }) {
  const rows = listStatements().filter((s) => s.kind === kind);
  const withRole = kind !== "Plainte";
  return (
    <>
      <PageHeader title={title} description={description} actions={<NoticeButton variant="primary">{action}</NoticeButton>} />
      <DataTable
        searchPlaceholder="Citoyen, agent ou mot du résumé"
        filters={withRole ? ["Victime", "Témoin", "Suspect"] : undefined}
        columns={[
          { label: kind === "Plainte" ? "Plaignant" : "Citoyen" },
          ...(withRole ? [{ label: "Rôle" }] : []),
          { label: "Résumé", className: "max-w-[420px]" },
          { label: "Agent" },
          { label: "Date", align: "right" as const },
        ]}
        rows={rows.map((s) => {
          const c = getCitizen(s.citizenId);
          const a = getAgent(s.agentId);
          return {
            id: s.id,
            filter: s.role,
            search: `${c ? fullName(c) : ""} ${a ? fullName(a) : ""} ${s.summary}`,
            cells: [
              <CitizenLink key="c" id={s.citizenId} />,
              ...(withRole ? [s.role ? <Badge key="r" tone={s.role === "Suspect" ? "danger" : s.role === "Victime" ? "warn" : "neutral"}>{s.role}</Badge> : "—"] : []),
              <span key="s" className="line-clamp-2">{s.summary}</span>,
              a ? fullName(a) : "—",
              <span key="d" className="tabular whitespace-nowrap">{formatDateTime(s.date)}</span>,
            ],
          };
        })}
        empty="Aucune entrée pour le moment."
      />
    </>
  );
}
