import { directory, formatDateTime, listStatements } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "./_cells";
import { EntryForm } from "./EntryForm";
import { citizenOptions } from "./options";

type Kind = "Plainte" | "Déposition" | "Interrogatoire";

export async function StatementRegister({ kind, title, description, action }: { kind: Kind; title: string; description: string; action: string }) {
  const [all, dir] = await Promise.all([listStatements(), directory()]);
  const rows = all.filter((s) => s.kind === kind);
  const withRole = kind !== "Plainte";
  return (
    <>
      <PageHeader title={title} description={description} />
      <div className="mb-6 flex">
        <EntryForm
          kind="statement"
          button={action}
          title={action}
          citizens={citizenOptions(dir)}
          fields={[
            { name: "statementKind", type: "hidden", value: kind },
            { name: "citizen", label: kind === "Plainte" ? "Plaignant" : "Citoyen", type: "citizen", required: true },
            ...(withRole ? [{ name: "role", label: "Rôle", type: "select" as const, options: ["Victime", "Témoin", "Suspect"] }] : []),
            { name: "summary", label: "Résumé", type: "textarea", required: true },
          ]}
        />
      </div>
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
        rows={rows.map((s) => ({
          id: s.id,
          filter: s.role,
          search: `${dir.citizenName(s.citizenId)} ${dir.agentName(s.agentId)} ${s.summary}`,
          cells: [
            <CitizenLink key="c" id={s.citizenId} name={dir.citizenName(s.citizenId)} />,
            ...(withRole ? [s.role ? <Badge key="r" tone={s.role === "Suspect" ? "danger" : s.role === "Victime" ? "warn" : "neutral"}>{s.role}</Badge> : "—"] : []),
            <span key="s" className="line-clamp-2">{s.summary}</span>,
            dir.agentName(s.agentId),
            <span key="d" className="tabular whitespace-nowrap">{formatDateTime(s.date)}</span>,
          ],
        }))}
        empty="Aucune entrée pour le moment."
      />
    </>
  );
}
