import type { Metadata } from "next";
import { ArrowRight, FileText, Folder, Link2, Play } from "lucide-react";
import { listSimple } from "@/lib/data";
import { inDivision, requireMe } from "@/lib/me";
import { Empty, PageHeader } from "@/components/ui";
import { EntryForm, StatusSelect } from "../../registry/EntryForm";
import { PA_DOC_CATEGORIES, SIMPLE } from "../../registry/simple";

export const metadata: Metadata = { title: "Ressources Police Academy" };

export default async function PaResourcesPage() {
  const pa = inDivision(await requireMe(), "Police Academy");
  const docs = (await listSimple("pa-doc")).filter((d) => d.status !== "Archivé");
  // Un thème retiré de la liste garde ses documents visibles, à la suite.
  const cats = [...new Set([...PA_DOC_CATEGORIES, ...docs.map((d) => d.category || "Autre")])].filter((c) => docs.some((d) => (d.category || "Autre") === c));
  const link = (url = "") => (/^https?:\/\//i.test(url) ? url : `https://${url.replace(/^\/+/, "")}`);
  /** Type de lien, pour l'icône et le badge. */
  const kindOf = (url = "") =>
    /youtu\.?be/i.test(url) ? { label: "YouTube", Icon: Play } : /docs\.google|drive\.google/i.test(url) ? { label: "GDoc", Icon: FileText } : { label: "Lien", Icon: Link2 };
  return (
    <>
      <PageHeader title="Ressources Police Academy" description="Documents de formation, rangés par thème."
        actions={pa && (
        <EntryForm
          kind="pa-doc"
          button="Ajouter un document"
          title="Nouveau document"
          citizens={[]}
          fields={[
            { name: "title", label: "Titre", type: "text", required: true, placeholder: "Ex. Tenue réglementaire" },
            { name: "category", label: "Thème", type: "select", options: PA_DOC_CATEGORIES, required: true },
            { name: "url", label: "Lien", type: "text", required: true, placeholder: "https://…" },
            { name: "note", label: "Description", type: "textarea" },
          ]}
        />
        )}
        />
      {cats.length ? (
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cats.map((cat) => {
            const items = docs.filter((d) => (d.category || "Autre") === cat);
            return (
              <section key={cat} className="card overflow-hidden">
                <header className="flex items-center gap-2.5 px-4 pt-4 pb-1">
                  <span aria-hidden className="h-5 w-1 rounded-full bg-accent" />
                  <Folder aria-hidden className="size-4 text-accent-ink" />
                  <h2 className="min-w-0 flex-1 truncate text-[13px] font-semibold uppercase tracking-wide text-accent-ink">{cat}</h2>
                  <span className="tabular rounded-md border border-line px-2 py-0.5 text-[11.5px] text-text-3">
                    {items.length} élément{items.length > 1 ? "s" : ""}
                  </span>
                </header>
                <ul className="space-y-2.5 p-4 pt-3">
                  {items.map((d) => {
                    const { label, Icon } = kindOf(d.url);
                    return (
                      <li key={d.id} className="rounded-[10px] border border-line bg-white/[0.02] transition-colors duration-150 hover:border-accent/40 hover:bg-accent/[0.06]">
                        <div className="group relative flex items-center gap-3 px-3.5 py-3.5">
                        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-accent/10 text-accent-ink">
                          <Icon className="size-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <a href={link(d.url)} target="_blank" rel="noreferrer" className="truncate font-semibold after:absolute after:inset-0 after:rounded-[10px] focus-visible:outline-none">
                              {d.title}
                            </a>
                            <span className="rounded border border-accent/30 px-1.5 py-px text-[10.5px] font-medium text-accent-ink">{label}</span>
                          </span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-text-2">{d.note || "Ouvrir la ressource"}</span>
                        </span>
                          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent-ink transition-transform duration-150 group-hover:translate-x-0.5">
                            <ArrowRight className="size-4" />
                          </span>
                        </div>
                        {pa && (
                          <div className="flex items-center justify-between gap-3 border-t border-line px-3.5 py-2 text-[11.5px] text-text-3">
                            <span className="truncate">Ajouté par {d.createdBy}</span>
                            <StatusSelect kind="pa-doc" id={d.id} status={d.status} options={SIMPLE["pa-doc"].statuses} />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <Empty>{pa ? "Aucun document. Ajoutez le premier avec le bouton ci-dessus." : "Aucun document pour l'instant."}</Empty>
        </div>
      )}
    </>
  );
}
