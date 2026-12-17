import type { Metadata } from "next";
import { Folder } from "lucide-react";
import { listSimple } from "@/lib/data";
import { inDivision, requireMe } from "@/lib/me";
import { PageHeader } from "@/components/ui";
import { EntryForm, StatusSelect } from "../../registry/EntryForm";
import { PA_DOC_CATEGORIES, SIMPLE } from "../../registry/simple";
import { BUILTIN_RESOURCES, type Resource } from "./builtin";
import { ResourceCard } from "./ResourceCard";

export const metadata: Metadata = { title: "Ressources Police Academy" };

type Item = Resource & { status?: string; createdBy?: string; stored?: boolean };

export default async function PaResourcesPage() {
  const pa = inDivision(await requireMe(), "Police Academy");
  const stored: Item[] = (await listSimple("pa-doc"))
    .filter((d) => d.status !== "Archivé" && (d.url || d.body))
    .map((d) => ({ id: d.id, title: d.title ?? "Document", category: d.category || "Autre", url: d.url, body: d.body, note: d.note, status: d.status, createdBy: d.createdBy, stored: true }));
  const items: Item[] = [...BUILTIN_RESOURCES, ...stored];
  // Un thème retiré de la liste garde ses documents visibles, à la suite.
  const cats = [...new Set([...PA_DOC_CATEGORIES, ...items.map((d) => d.category)])].filter((c) => items.some((d) => d.category === c));
  return (
    <>
      <PageHeader title="Ressources Police Academy" description="Documents de formation, rangés par thème. Tout s'ouvre ici, sans quitter le MDT."
        actions={pa && (
        <EntryForm
          kind="pa-doc"
          button="Ajouter un document"
          title="Nouveau document"
          citizens={[]}
          fields={[
            { name: "title", label: "Titre", type: "text", required: true, placeholder: "Ex. Tenue réglementaire" },
            { name: "category", label: "Thème", type: "select", options: PA_DOC_CATEGORIES, required: true },
            { name: "url", label: "Lien (Google Doc ou YouTube)", type: "text", placeholder: "https://…", hint: "Ou laissez vide et écrivez le texte plus bas." },
            { name: "note", label: "Description courte", type: "text", placeholder: "Facultatif" },
            { name: "body", label: "Texte (si pas de lien)", type: "textarea", placeholder: "**gras**, *italique*, - liste, > citation" },
          ]}
        />
        )}
        />
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cats.map((cat) => {
          const list = items.filter((d) => d.category === cat);
          return (
            <section key={cat} className="card overflow-hidden">
              <header className="flex items-center gap-2.5 px-4 pt-4 pb-1">
                <span aria-hidden className="h-5 w-1 rounded-full bg-accent" />
                <Folder aria-hidden className="size-4 text-accent-ink" />
                <h2 className="min-w-0 flex-1 truncate text-[13px] font-semibold uppercase tracking-wide text-accent-ink">{cat}</h2>
                <span className="tabular rounded-md border border-line px-2 py-0.5 text-[11.5px] text-text-3">
                  {list.length} élément{list.length > 1 ? "s" : ""}
                </span>
              </header>
              <ul className="space-y-2.5 p-4 pt-3">
                {list.map((d) => (
                  <li key={d.id} className="rounded-[10px] border border-line bg-white/[0.02] transition-colors duration-150 hover:border-accent/40 hover:bg-accent/[0.06]">
                    <ResourceCard r={{ id: d.id, title: d.title, category: d.category, url: d.url, body: d.body, note: d.note }} />
                    {pa && d.stored && (
                      <div className="flex items-center justify-between gap-3 border-t border-line px-3.5 py-2 text-[11.5px] text-text-3">
                        <span className="truncate">Ajouté par {d.createdBy}</span>
                        <StatusSelect kind="pa-doc" id={d.id} status={d.status ?? "Publié"} options={SIMPLE["pa-doc"].statuses} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
