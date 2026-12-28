import Link from "next/link";
import { Printer } from "lucide-react";
import { directory, formatDateTime, listStatements } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "./_cells";
import { EntryForm } from "./EntryForm";
import { citizenOptions } from "./options";
import { statementFields } from "./specs";
import { RowDelete } from "./RowDelete";
import { EditStatement } from "./EditStatement";
import { removeEntry } from "./actions";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";

const PAGE: Record<Kind, string> = {
  Plainte: "/police/registry/complaints",
  "Déposition": "/police/registry/depositions",
  Interrogatoire: "/police/registry/interrogations",
};
const LABEL: Record<Kind, string> = {
  Plainte: "cette plainte",
  "Déposition": "cette déposition",
  Interrogatoire: "cet interrogatoire",
};
const EDIT_TITLE: Record<Kind, string> = {
  Plainte: "Modifier la plainte de",
  "Déposition": "Modifier la déposition de",
  Interrogatoire: "Modifier l'interrogatoire de",
};

type Kind = "Plainte" | "Déposition" | "Interrogatoire";

/** Retire les balises HTML pour l'aperçu dans le tableau et la recherche texte. */
function plainSummary(summary: string) {
  return summary
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export async function StatementRegister({ kind, title, description, action }: { kind: Kind; title: string; description: string; action: string }) {
  const [all, dir, me] = await Promise.all([listStatements(), directory(), requireMe()]);
  const canDelete = await can(me, PAGE[kind], "admin", isHighRank(me));
  const rows = all.filter((s) => s.kind === kind);
  const withRole = kind !== "Plainte";
  const fields = statementFields(kind).map((f) => (f.type === "textarea" ? { ...f, type: "richtext" as const } : f));

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <EntryForm
            kind="statement"
            button={action}
            title={action}
            citizens={citizenOptions(dir)}
            fields={fields}
          />
        }
      />
      <DataTable
        searchPlaceholder="Citoyen, agent ou mot du résumé"
        filters={withRole ? ["Victime", "Témoin", "Suspect"] : undefined}
        columns={[
          { label: kind === "Plainte" ? "Plaignant" : "Citoyen" },
          ...(withRole ? [{ label: "Rôle" }] : []),
          ...(withRole ? [] : [{ label: "Mis en cause" }]),
          { label: "Résumé", className: "max-w-[420px]" },
          { label: "Agent" },
          { label: "Date", align: "right" as const },
          { label: "", className: canDelete ? "w-28" : "w-20" },
        ]}
        rows={rows.map((s) => {
          const text = plainSummary(s.summary);
          const canEdit = s.agentId === me.username || canDelete;
          return {
            id: s.id,
            agent: dir.agentName(s.agentId),
            filter: s.role,
            search: `${dir.citizenName(s.citizenId)} ${s.accusedId ? dir.citizenName(s.accusedId) : ""} ${dir.agentName(s.agentId)} ${text}`,
            cells: [
              <CitizenLink key="c" id={s.citizenId} name={dir.citizenName(s.citizenId)} />,
              ...(withRole ? [s.role ? <Badge key="r" tone={s.role === "Suspect" ? "danger" : s.role === "Victime" ? "warn" : "neutral"}>{s.role}</Badge> : "—"] : []),
              ...(withRole ? [] : [s.accusedId ? <CitizenLink key="m" id={s.accusedId} name={dir.citizenName(s.accusedId)} /> : "—"]),
              <span key="s" className="line-clamp-2">{text}</span>,
              dir.agentName(s.agentId),
              <span key="d" className="tabular whitespace-nowrap">{formatDateTime(s.date)}</span>,
              <div key="p" className="flex justify-end gap-0.5">
                <Link href={`/police/registry/statements/${s.id}/imprimer`} aria-label="Imprimer ou PDF" title="Imprimer ou PDF" className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                  <Printer aria-hidden className="size-4" />
                </Link>
                {canEdit && (
                  <EditStatement
                    statement={{ id: s.id, kind: s.kind, role: s.role, summary: s.summary, qa: s.qa }}
                    title={`${EDIT_TITLE[kind]} ${dir.citizenName(s.citizenId)}`}
                  />
                )}
                {canDelete && <RowDelete action={removeEntry.bind(null, "statement", s.id)} label={LABEL[kind]} />}
              </div>,
            ],
          };
        })}
        empty="Aucune entrée pour le moment."
      />
    </>
  );
}