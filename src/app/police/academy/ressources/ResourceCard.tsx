"use client";

import { Fragment, type ReactNode } from "react";
import { ArrowRight, FileText, Link2, Play, ScrollText } from "lucide-react";
import { Modal } from "@/components/Modal";
import { embedUrl, kindOf, type Resource } from "./builtin";

const KINDS = {
  video: { label: "Vidéo", Icon: Play },
  doc: { label: "GDoc", Icon: FileText },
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
    <div className="space-y-3 text-[14px] leading-relaxed text-text-2">
      {text.split(/\n{2,}/).map((block, i) => {
        const lines = block.split("\n");
        if (lines.every((l) => l.startsWith("> ")))
          return <blockquote key={i} className="border-l-2 border-accent/60 bg-accent/[0.06] py-2 pr-3 pl-3.5 italic">{inline(lines.map((l) => l.slice(2)).join(" "))}</blockquote>;
        return (
          <div key={i} className="space-y-1">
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

/** Carte d'une ressource : s'ouvre dans une fenêtre du MDT (document, vidéo ou texte), sans quitter la page. */
export function ResourceCard({ r }: { r: Resource }) {
  const kind = kindOf(r);
  const { label, Icon } = KINDS[kind];
  return (
    <Modal
      title={r.title}
      subtitle={r.category}
      width={kind === "text" ? 680 : 1040}
      triggerClass="group flex w-full items-center gap-3 rounded-[10px] px-3.5 py-3.5 text-left focus-visible:outline-2 focus-visible:outline-accent"
      trigger={
        <>
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-accent/10 text-accent-ink">
            <Icon className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-text">{r.title}</span>
              <span className="rounded border border-accent/30 px-1.5 py-px text-[10.5px] font-medium text-accent-ink">{label}</span>
            </span>
            <span className="mt-0.5 block truncate text-[12.5px] text-text-2">{r.note || "Ouvrir la ressource"}</span>
          </span>
          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent-ink transition-transform duration-150 group-hover:translate-x-0.5">
            <ArrowRight className="size-4" />
          </span>
        </>
      }
    >
      {kind === "text" ? (
        <Body text={r.body ?? ""} />
      ) : (
        <div className="-m-5">
          <iframe
            src={embedUrl(r.url)}
            title={r.title}
            className={kind === "video" ? "block aspect-video w-full bg-black" : "block h-[min(72dvh,820px)] w-full bg-white"}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            loading="lazy"
          />
          {kind === "link" && (
            <p className="border-t border-line px-5 py-2.5 text-[12px] text-text-3">Page vide ? Ce site refuse d&apos;être affiché dans le MDT.</p>
          )}
        </div>
      )}
    </Modal>
  );
}
