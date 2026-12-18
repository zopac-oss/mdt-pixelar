"use client";

import { Fragment, useRef, useState, type ReactNode } from "react";
import { FileText, Link2, Play, ScrollText, Trash2 } from "lucide-react";
import { ConfirmAction } from "@/components/ConfirmAction";
import { cn } from "@/lib/cn";
import { embedUrl, kindOf, type Resource } from "./builtin";
import { deletePaResource } from "./actions";

const KINDS = {
  video: { label: "Vidéo", Icon: Play },
  doc: { label: "Document", Icon: FileText },
  text: { label: "Texte", Icon: ScrollText },
  link: { label: "Lien", Icon: Link2 },
};

/** Gras **…**, italique *…*, étiquette `…` : le reste est écrit tel quel. */
function inline(line: string): ReactNode[] {
  return line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, i) => {
    if (/^\*\*.+\*\*$/.test(part)) return <strong key={i} className="font-semibold text-text">{part.slice(2, -2)}</strong>;
    if (/^\*.+\*$/.test(part)) return <em key={i} className="text-text-2">{part.slice(1, -1)}</em>;
    if (/^`.+`$/.test(part)) return <span key={i} className="rounded-md bg-accent/15 px-2 py-0.5 text-[12.5px] font-semibold text-accent-ink">{part.slice(1, -1)}</span>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function Body({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-[68ch] space-y-3.5 text-[14.5px] leading-relaxed text-text-2">
      {text.split(/\n{2,}/).map((block, i) => {
        const lines = block.split("\n");
        if (lines.every((l) => l.startsWith("> ")))
          return <blockquote key={i} className="rounded-r-lg border-l-2 border-accent/60 bg-accent/[0.06] py-2.5 pr-3 pl-4 italic">{inline(lines.map((l) => l.slice(2)).join(" "))}</blockquote>;
        return (
          <div key={i} className="space-y-1.5">
            {lines.map((l, j) =>
              l.startsWith("- ") ? (
                <p key={j} className="flex gap-2 pl-4"><span aria-hidden className="text-accent-ink">•</span><span>{inline(l.slice(2))}</span></p>
              ) : (
                <p key={j}>{inline(l)}</p>
              ),
            )}
          </div>
        );
      })}
    </div>
  );
}

export type Group = { cat: string; items: Resource[] };

/** Liste des ressources à gauche, lecture à droite dans la page : rien ne s'ouvre hors du MDT. */
export function ResourceBrowser({ groups, canDelete }: { groups: Group[]; canDelete: boolean }) {
  const all = groups.flatMap((g) => g.items);
  const [sel, setSel] = useState(all[0]?.id);
  const reader = useRef<HTMLElement>(null);
  const r = all.find((x) => x.id === sel) ?? all[0];
  if (!r) return <div className="card p-8 text-center text-text-3">Aucune ressource pour l&apos;instant.</div>;
  const kind = kindOf(r);
  const { label, Icon } = KINDS[kind];

  const pick = (id: string) => {
    setSel(id);
    // Sur un écran étroit, la lecture est sous la liste : on y descend.
    if (window.matchMedia("(max-width: 1023px)").matches) requestAnimationFrame(() => reader.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <nav aria-label="Ressources" className="card overflow-y-auto p-2 lg:h-[calc(100dvh-236px)] lg:min-h-[420px]">
        {groups.map((g) => (
          <section key={g.cat} className="mb-1 last:mb-0">
            <h2 className="flex items-center justify-between px-3 pt-3 pb-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-text-3">
              {g.cat}
              <span className="tabular font-medium">{g.items.length}</span>
            </h2>
            <ul>
              {g.items.map((x) => {
                const k = KINDS[kindOf(x)];
                const on = x.id === r.id;
                return (
                  <li key={x.id}>
                    <button
                      type="button"
                      onClick={() => pick(x.id)}
                      aria-current={on ? "true" : undefined}
                      className={cn(
                        "flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-[13.5px] transition-colors duration-150",
                        on ? "bg-accent/15 font-semibold text-text" : "text-text-2 hover:bg-hover hover:text-text",
                      )}
                    >
                      <k.Icon aria-hidden className={cn("size-4 shrink-0", on ? "text-accent-ink" : "text-text-3")} />
                      <span className="min-w-0 flex-1 truncate">{x.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>

      <article ref={reader} aria-label={r.title} className="card flex h-[78dvh] min-h-[420px] scroll-mt-4 flex-col overflow-hidden lg:h-[calc(100dvh-236px)]">
        <header className="flex items-center gap-3 border-b border-line px-5 py-3">
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-accent/10 text-accent-ink">
            <Icon className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[16px] font-semibold">{r.title}</h2>
            <p className="truncate text-[12.5px] text-text-3">
              {r.category} · {label}
              {r.note ? ` · ${r.note}` : ""}
            </p>
          </div>
          {canDelete && (
            <ConfirmAction action={() => deletePaResource(r.id)} ask={`Retirer « ${r.title} » ?`} label="Retirer cette ressource" className="btn btn-ghost h-10 shrink-0 gap-2">
              <Trash2 aria-hidden className="size-4" />
              Retirer
            </ConfirmAction>
          )}
        </header>
        {kind === "text" ? (
          <div className="flex-1 overflow-y-auto px-5 py-6">
            <Body text={r.body ?? ""} />
          </div>
        ) : (
          <div className={cn("flex flex-1 flex-col", kind === "video" ? "items-center justify-center bg-black" : "bg-white")}>
            <iframe
              key={r.id}
              src={embedUrl(r.url)}
              title={r.title}
              className={kind === "video" ? "aspect-video max-h-full w-full" : "w-full flex-1"}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        )}
      </article>
    </div>
  );
}
