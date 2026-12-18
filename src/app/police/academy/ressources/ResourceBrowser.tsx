"use client";

import { useEffect, useRef, useState } from "react";
import { preconnect } from "react-dom";
import { ArrowLeft, BookOpenCheck, FileText, Link2, Play, ScrollText, Trash2 } from "lucide-react";
import { ConfirmAction } from "@/components/ConfirmAction";
import { cn } from "@/lib/cn";
import { embedUrl, gdocId, kindOf, type Resource } from "./builtin";
import { deletePaResource } from "./actions";
import { GuideView, inline, shotUrl } from "./Guide";
import type { Shot } from "./guides";

const KINDS = {
  guide: { label: "Guide", Icon: BookOpenCheck },
  video: { label: "Vidéo", Icon: Play },
  doc: { label: "Document", Icon: FileText },
  text: { label: "Texte", Icon: ScrollText },
  link: { label: "Lien", Icon: Link2 },
};

function Body({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-[68ch] space-y-3.5 text-[14.5px] leading-relaxed text-text-2">
      {text.split(/\n{2,}/).map((block, i) => {
        const lines = block.split("\n");
        if (lines.every((l) => l.startsWith("> ")))
          return <blockquote key={i} className="rounded-lg border border-accent/25 bg-accent/[0.06] px-4 py-3 italic">{inline(lines.map((l) => l.slice(2)).join(" "))}</blockquote>;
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

/** Affiché le temps que Google ou YouTube charge le document (quelques secondes, surtout dans la tablette en jeu). */
function Loading() {
  return (
    <div role="status" className="absolute inset-0 z-10 grid place-items-center bg-panel">
      <span className="flex items-center gap-2.5 text-[13.5px] text-text-2">
        <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-accent/30 border-t-accent" />
        Chargement du document…
      </span>
    </div>
  );
}

export type Group = { cat: string; items: Resource[] };

/** Liste des ressources à gauche, lecture à droite dans la page : rien ne s'ouvre hors du MDT. */
export function ResourceBrowser({ groups, canDelete }: { groups: Group[]; canDelete: boolean }) {
  const all = groups.flatMap((g) => g.items);
  const [sel, setSel] = useState(all[0]?.id);
  const reader = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const r = all.find((x) => x.id === sel) ?? all[0];
  // Google Docs : le texte est lu par le serveur et affiché avec la mise en page du MDT (bien plus rapide
  // que l'aperçu Google). Tous sont chargés d'avance, l'un après l'autre. null : échec, on montre l'aperçu Google.
  const [texts, setTexts] = useState<Record<string, string | null>>({});
  // Lien cliqué dans un document : affiché dans le lecteur, avec un retour au document
  const [sub, setSub] = useState<string | null>(null);
  // Photo agrandie dans le lecteur (guide ou capture d'un Google Doc) ; le texte reste à sa place dessous
  const [zoom, setZoom] = useState<Shot | null>(null);
  const native = (x?: Resource) => !!x && kindOf(x) === "doc" && !!gdocId(x.url) && texts[x.id] !== null;
  const firstId = r?.id;
  const docIds = all.filter((x) => kindOf(x) === "doc" && gdocId(x.url)).map((x) => x.id).join(",");
  useEffect(() => {
    // Ouvre la connexion vers YouTube et Google avant le premier clic
    preconnect("https://www.youtube-nocookie.com");
    preconnect("https://docs.google.com");
    const ids = docIds ? docIds.split(",") : [];
    const order = firstId && ids.includes(firstId) ? [firstId, ...ids.filter((i) => i !== firstId)] : ids;
    let stop = false;
    (async () => {
      for (const id of order) {
        if (stop) return;
        const html = await fetch(`/api/pa-doc?id=${encodeURIComponent(id)}`)
          .then((res) => res.json() as Promise<{ html: string | null }>)
          .then((d) => d.html)
          .catch(() => null);
        if (!stop) setTexts((t) => ({ ...t, [id]: html }));
      }
    })();
    return () => {
      stop = true;
    };
    // Une seule fois par liste de documents : le choix d'un document ne relance pas le chargement
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docIds]);
  // Les autres documents en aperçu Google déjà ouverts restent chargés (cachés) : y revenir est immédiat.
  const [kept, setKept] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<string[]>([]);
  if (!r) return <div className="card p-8 text-center text-text-3">Aucune ressource pour l&apos;instant.</div>;
  const kind = kindOf(r);
  const remove = canDelete && (
    <ConfirmAction action={() => deletePaResource(r.id)} ask={`Retirer « ${r.title} » ?`} label="Retirer cette ressource" className="btn btn-ghost h-10 shrink-0 gap-2">
      <Trash2 aria-hidden className="size-4" />
      Retirer
    </ConfirmAction>
  );
  const { label, Icon } = KINDS[kind];
  const own = native(r);
  const frame = kind === "doc" && !own;

  // Aperçus Google gardés chargés : les 4 derniers ouverts, plus celui affiché
  const docs = frame && !kept.includes(r.id) ? [...kept, r.id] : kept;

  const pick = (id: string) => {
    if (frame) setKept(docs.filter((d) => d !== id).slice(-4));
    setSub(null);
    setZoom(null);
    setSel(id);
    body.current?.scrollTo({ top: 0 });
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
        {kind !== "guide" && (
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
          {remove}
        </header>
        )}
        {kind === "guide" && r.guide && (
          <div ref={body} className={cn("relative min-h-0 flex-1 overflow-y-auto", zoom && "hidden")}>
            <GuideView
              key={r.id}
              id={r.id}
              title={r.title}
              category={r.category}
              guide={r.guide}
              actions={remove}
              onZoom={(s) => setZoom({ ...s, src: shotUrl(s.src) })}
              onOpen={(id) => all.some((x) => x.id === id) && pick(id)}
            />
          </div>
        )}
        {kind === "text" && (
          <div className="flex-1 overflow-y-auto px-5 py-6">
            <Body text={r.body ?? ""} />
          </div>
        )}
        {kind === "video" && (
          <div className="relative flex flex-1 flex-col items-center justify-center bg-black">
            {!loaded.includes(r.id) && <Loading />}
            <iframe
              key={r.id}
              src={embedUrl(r.url)}
              title={r.title}
              onLoad={() => setLoaded((l) => [...l, r.id])}
              className="aspect-video max-h-full w-full"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        )}
        {own && sub && (
          <div className="flex min-h-0 flex-1 flex-col">
            <button type="button" onClick={() => setSub(null)} className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-5 text-left text-[13px] text-accent-ink hover:bg-hover">
              <ArrowLeft aria-hidden className="size-4" />
              Retour au document
            </button>
            <iframe key={sub} src={embedUrl(sub)} title="Lien du document" className="min-h-0 w-full flex-1 bg-white" allow="autoplay; encrypted-media; fullscreen" allowFullScreen />
          </div>
        )}
        {(own || kind === "guide") && !sub && zoom && (
          <div className="flex min-h-0 flex-1 flex-col">
            <button type="button" onClick={() => setZoom(null)} className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-5 text-left text-[13px] text-accent-ink hover:bg-hover">
              <ArrowLeft aria-hidden className="size-4" />
              {kind === "guide" ? "Retour au guide" : "Retour au document"}
            </button>
            <figure className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 bg-black p-3">
              {/* Photo d'origine, en pleine taille */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={zoom.src} alt={zoom.alt} className="min-h-0 max-w-full flex-1 rounded-lg object-contain" />
              {zoom.caption && <figcaption className="shrink-0 text-[12.5px] text-white/70">{zoom.caption}</figcaption>}
            </figure>
          </div>
        )}
        {own && !sub && (
          <div className={cn("relative min-h-0 flex-1 overflow-y-auto px-5 py-6", zoom && "hidden")}>
            {texts[r.id] === undefined ? (
              <Loading />
            ) : (
              <div
                className="rich gdoc mx-auto max-w-[75ch]"
                // Grandes images : agrandies dans la page ; liens : ouverts dans le lecteur, jamais hors du MDT
                onClick={(e) => {
                  const t = e.target as HTMLElement;
                  if (t instanceof HTMLImageElement && t.classList.contains("gdoc-big") && !t.closest("a")) return setZoom({ src: t.src, alt: t.alt || "Capture du document" });
                  const a = t.closest("a");
                  const href = a?.getAttribute("href");
                  if (!a || !href) return;
                  e.preventDefault();
                  if (/^https?:\/\//i.test(href)) setSub(href);
                }}
                dangerouslySetInnerHTML={{ __html: texts[r.id] ?? "" }}
              />
            )}
          </div>
        )}
        {(frame || kind === "link" || docs.length > 0) && (
          <div className={cn("relative flex-1 bg-white", !frame && kind !== "link" && "hidden")}>
            {(frame || kind === "link") && !loaded.includes(r.id) && <Loading />}
            {kind === "link" && (
              <iframe key={r.id} src={embedUrl(r.url)} title={r.title} onLoad={() => setLoaded((l) => [...l, r.id])} className="absolute inset-0 size-full" />
            )}
            {all
              .filter((x) => docs.includes(x.id))
              .map((x) => (
                <iframe
                  key={x.id}
                  src={embedUrl(x.url)}
                  title={x.title}
                  onLoad={() => setLoaded((l) => [...l, x.id])}
                  className={cn("absolute inset-0 size-full", x.id !== r.id && "invisible")}
                  aria-hidden={x.id !== r.id || undefined}
                  tabIndex={x.id !== r.id ? -1 : undefined}
                />
              ))}
          </div>
        )}
      </article>
    </div>
  );
}
