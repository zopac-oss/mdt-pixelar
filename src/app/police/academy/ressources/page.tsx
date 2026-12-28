import type { Metadata } from "next";
import { get } from "@/lib/store";
import { listSimple } from "@/lib/data";
import { commands, inDivision, requireMe } from "@/lib/me";
import { PageHeader } from "@/components/ui";
import { EntryForm } from "../../registry/EntryForm";
import { PA_DOC_CATEGORIES } from "../../registry/simple";
import { BUILTIN_RESOURCES, type Resource } from "./builtin";
import { ResourceBrowser } from "./ResourceBrowser";
import type { HiddenResources } from "./actions";

export const metadata: Metadata = { title: "Ressources Police Academy" };

export default async function PaResourcesPage() {
  const me = await requireMe();
  const pa = inDivision(me, "Police Academy");
  // Retirer une ressource : seulement le Commanding Officer de la Police Academy (pas le grade seul)
  const lead = commands(me, "Police Academy");
  const [docs, hidden] = await Promise.all([listSimple("pa-doc"), get<HiddenResources>("pa-settings", "resources")]);
  const gone = new Set(hidden?.hidden ?? []);
  const items: Resource[] = [
    ...BUILTIN_RESOURCES.filter((r) => !gone.has(r.id)),
    ...docs
      .filter((d) => d && d.status !== "Archivé" && (d.url || d.body))
      .map((d) => ({
        id: String(d.id),
        title: typeof d.title === "string" && d.title.trim() ? d.title : "Document",
        category: typeof d.category === "string" && d.category.trim() ? d.category : "Autre",
        url: typeof d.url === "string" ? d.url : undefined,
        body: typeof d.body === "string" ? d.body : undefined,
        note: typeof d.note === "string" ? d.note : undefined,
        sourceBuiltinId: typeof d.sourceBuiltinId === "string" ? d.sourceBuiltinId : undefined,
      })),
  ];
  // Un thème retiré de la liste garde ses documents visibles, à la suite.
  const cats = [...new Set([...PA_DOC_CATEGORIES, ...items.map((d) => d.category)])];
  const groups = cats.map((cat) => ({ cat, items: items.filter((d) => d.category === cat) })).filter((g) => g.items.length);
  return (
    <>
      <PageHeader
        title="Ressources Police Academy"
        description="Documents de formation, rangés par thème. Choisissez-en un dans la liste pour le lire ici."
        actions={
          pa && (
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
          )
        }
      />
      <ResourceBrowser groups={groups} canDelete={lead} />
    </>
  );
}