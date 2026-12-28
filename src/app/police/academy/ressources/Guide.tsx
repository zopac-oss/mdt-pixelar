"use client";

import Image from "next/image";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, CircleAlert, CircleCheck, Expand, Info, Radio, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Block, Guide as GuideData, Shot, Tone } from "./guides";
import { PA_IMAGES } from "./pa-images";

/** Gras **…**, italique *…*, étiquette `…`. */
export function inline(line: string): ReactNode[] {
  return line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, i) => {
    if (/^\*\*.+\*\*$/.test(part)) return <strong key={i} className="font-semibold text-text">{part.slice(2, -2)}</strong>;
    if (/^\*.+\*$/.test(part)) return <em key={i} className="text-text-2">{part.slice(1, -1)}</em>;
    if (/^`.+`$/.test(part)) return <span key={i} className="rounded-md bg-accent/15 px-2 py-0.5 text-[12.5px] font-semibold text-accent-ink">{part.slice(1, -1)}</span>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export const shotUrl = (src: string) => `/pa/${src}`;

const TONES: Record<Tone, { box: string; icon: string; Icon: typeof Info }> = {
  info: { box: "border-accent/30 bg-accent/[0.07]", icon: "text-accent-ink", Icon: Info },
  warn: { box: "border-warn/35 bg-warn-soft", icon: "text-warn", Icon: TriangleAlert },
  danger: { box: "border-danger/35 bg-danger-soft", icon: "text-danger", Icon: CircleAlert },
  ok: { box: "border-ok/35 bg-ok-soft", icon: "text-ok", Icon: CircleCheck },
};

/** Photo encadrée : un appui l'agrandit dans le lecteur. */
function Photo({ shot, onZoom, className }: { shot: Shot; onZoom: (s: Shot) => void; className?: string }) {
  const [w, h] = PA_IMAGES[shot.src] ?? [1600, 900];
  return (
    // Petite photo : pas trop agrandie, pour rester nette
    <figure className={cn("mx-auto min-w-0", className)} style={{ maxWidth: Math.max(w * 1.5, 320) }}>
      <button
        type="button"
        onClick={() => onZoom(shot)}
        aria-label={`Agrandir : ${shot.alt}`}
        className="group relative block w-full overflow-hidden rounded-xl border border-line-strong bg-raised transition-[border-color,transform] duration-150 ease-[var(--ease-out)] hover:border-accent/60 active:scale-[0.99]"
      >
        <Image src={shotUrl(shot.src)} alt={shot.alt} width={w} height={h} sizes="(min-width: 1024px) 760px, 100vw" className="h-auto w-full" />
        <span aria-hidden className="absolute top-2 right-2 grid size-8 place-items-center rounded-lg bg-black/55 text-white/90 opacity-80 transition-opacity duration-150 group-hover:opacity-100">
          <Expand className="size-4" />
        </span>
      </button>
      {shot.caption && <figcaption className="mt-2 text-center text-[12.5px] text-text-3">{shot.caption}</figcaption>}
    </figure>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((x, i) => (
        <li key={i} className="flex gap-2.5">
          <span aria-hidden className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-accent/70" />
          <span>{inline(x)}</span>
        </li>
      ))}
    </ul>
  );
}

function BlockView({ b, onZoom, onOpen }: { b: Block; onZoom: (s: Shot) => void; onOpen: (id: string) => void }) {
  switch (b.t) {
    case "h":
      return (
        <h3 id={`g-${b.id}`} data-section={b.id} className="scroll-mt-16 pt-4 text-[17px] font-semibold tracking-tight text-text first:pt-0">
          {b.text}
        </h3>
      );
    case "p":
      return <p>{inline(b.text)}</p>;
    case "list":
      return <Bullets items={b.items} />;
    case "shot":
      return <Photo shot={b.shot} onZoom={onZoom} />;
    case "shots":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {b.items.map((s) => (
            <Photo key={s.src} shot={s} onZoom={onZoom} />
          ))}
        </div>
      );
    case "steps":
      return (
        <ol className="relative">
          {b.items.map((s, i) => (
            <li key={i} className="relative flex gap-4 pb-6 last:pb-0">
              {/* Fil qui relie les étapes */}
              {i < b.items.length - 1 && <span aria-hidden className="absolute top-9 bottom-0 left-[15px] w-px bg-line-strong" />}
              <span className="tabular relative grid size-8 shrink-0 place-items-center rounded-full border border-accent/40 bg-accent/15 text-[13px] font-semibold text-accent-ink">
                {(b.start ?? 1) + i}
              </span>
              <div className="min-w-0 flex-1 space-y-2.5 pt-1">
                <p className="text-[15px] font-semibold text-text">{s.title}</p>
                {s.text && <p>{inline(s.text)}</p>}
                {s.points && <Bullets items={s.points} />}
                {s.shot && <Photo shot={s.shot} onZoom={onZoom} className="pt-1" />}
              </div>
            </li>
          ))}
        </ol>
      );
    case "note": {
      const t = TONES[b.tone];
      return (
        <aside className={cn("flex gap-3 rounded-xl border px-4 py-3.5", t.box)}>
          <t.Icon aria-hidden className={cn("mt-0.5 size-[18px] shrink-0", t.icon)} />
          <div className="min-w-0 space-y-1.5">
            <p className="font-semibold text-text">{b.title}</p>
            <p>{inline(b.text)}</p>
            {b.items && <Bullets items={b.items} />}
          </div>
        </aside>
      );
    }
    case "radio":
      return (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-raised/50">
          {b.items.map((r, i) => (
            <li key={i} className="flex gap-3 px-4 py-3">
              <Radio aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-ink" />
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold tracking-wide text-text-3 uppercase">{r.when}</p>
                <p className="mt-0.5 text-[14px] leading-relaxed font-medium text-text">« {r.call} »</p>
              </div>
            </li>
          ))}
        </ul>
      );
    case "cards":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          {b.items.map((c, i) => (
            <div key={i} className="rounded-xl border border-line bg-raised/50 px-4 py-3.5">
              <p className="mb-1.5 font-semibold text-text">{c.title}</p>
              {c.text && <p className="text-[14px]">{inline(c.text)}</p>}
              {c.points && <Bullets items={c.points} />}
            </div>
          ))}
        </div>
      );
    case "facts":
      return (
        <dl className="divide-y divide-line overflow-hidden rounded-xl border border-line">
          {b.items.map(([k, v]) => (
            <div key={k} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[140px_minmax(0,1fr)] sm:gap-4">
              <dt className="font-semibold text-text">{k}</dt>
              <dd>{inline(v)}</dd>
            </div>
          ))}
        </dl>
      );
    case "read":
      return (
        <section className="rounded-xl border border-accent/30 bg-accent/[0.06] px-5 py-4">
          <p className="mb-3 text-[11.5px] font-semibold tracking-wide text-accent-ink uppercase">{b.title}</p>
          <div className="space-y-2 border-l-2 border-accent/50 pl-4 text-[15px] leading-relaxed text-text">
            {b.text.split("\n").map((l, i) => (
              <p key={i} dangerouslySetInnerHTML={{ __html: l }} />
            ))}
          </div>
          {b.questions && (
            <ul className="mt-4 space-y-2">
              {b.questions.map((q) => (
                <li key={q} className="rounded-lg bg-panel px-3.5 py-2.5 font-semibold text-text">
                  {q}
                  <span className="block text-[12.5px] font-normal text-text-3">Réponse obligatoire</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      );
    case "codes":
      return (
        <div className="grid items-start gap-3 sm:grid-cols-2">
          {b.groups.map((g) => (
            <div key={g.title} className="overflow-hidden rounded-xl border border-line">
            <table className="w-full text-[13.5px]">
              <caption className="border-b border-line bg-raised px-3 py-2.5 text-left text-[13px] font-semibold text-text">{g.title}</caption>
              <thead className="text-left text-[11.5px] tracking-wide text-text-3 uppercase">
                <tr>
                  <th scope="col" className="w-[7.5rem] px-3 py-2 font-semibold">Code</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Signification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {g.rows.map(([code, label]) => (
                  <tr key={code}>
                    <th scope="row" className="tabular px-3 py-2 text-left font-semibold whitespace-nowrap text-accent-ink">{code}</th>
                    <td className="px-3 py-2 text-text">{label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          ))}
        </div>
      );
    case "see":
      return (
        <button
          type="button"
          onClick={() => onOpen(b.id)}
          className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-line bg-raised/50 px-4 text-left transition-[border-color,transform] duration-150 ease-[var(--ease-out)] hover:border-accent/60 active:scale-[0.99]"
        >
          <span className="flex-1 text-[14px]">
            <span className="text-text-3">Voir aussi · </span>
            <span className="font-semibold text-text">{b.text}</span>
          </span>
          <ArrowRight aria-hidden className="size-4 shrink-0 text-accent-ink" />
        </button>
      );
    case "table": {
      const hasShot = b.rows.some((r) => r.shot);
      return (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full border-collapse text-left text-[13.5px]">
            <thead className="border-b border-line bg-raised text-[11.5px] font-semibold tracking-wide text-text-3 uppercase">
              <tr>
                {b.headers.map((h, i) => (
                  <th key={i} scope="col" className="px-3.5 py-2.5">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {b.rows.map((row, i) => {
                const dims = row.shot ? PA_IMAGES[row.shot.src] ?? [160, 96] : null;
                return (
                  <tr key={i} className="transition-colors hover:bg-hover/50">
                    {hasShot && (
                      <td className="w-28 px-3 py-2">
                        {row.shot && dims ? (
                          <button
                            type="button"
                            onClick={() => onZoom(row.shot!)}
                            aria-label={`Agrandir : ${row.shot.alt}`}
                            className="group block w-24 overflow-hidden rounded-lg border border-line-strong bg-raised transition-[border-color,transform] duration-150 hover:border-accent/60 active:scale-[0.98]"
                          >
                            <Image
                              src={shotUrl(row.shot.src)}
                              alt={row.shot.alt}
                              width={dims[0]}
                              height={dims[1]}
                              sizes="96px"
                              className="h-14 w-full object-cover"
                            />
                          </button>
                        ) : (
                          <span className="text-text-3">—</span>
                        )}
                      </td>
                    )}
                    <th scope="row" className="px-3.5 py-2.5 font-semibold whitespace-nowrap text-text">
                      {inline(row.weapon)}
                    </th>
                    <td className="px-3.5 py-2.5 text-text-2">{inline(row.category)}</td>
                    <td className="tabular px-3.5 py-2.5 whitespace-nowrap text-accent-ink">
                      {inline(row.caliber)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }
  }
}

/** Un guide de la Police Academy : en-tête, sommaire qui suit la lecture, puis le contenu. */
export function GuideView({ id, title, category, guide, actions, onZoom, onOpen }: { id: string; title: string; category: string; guide: GuideData; actions?: ReactNode; onZoom: (s: Shot) => void; onOpen: (id: string) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const sections = guide.blocks.filter((b): b is Extract<Block, { t: "h" }> => b.t === "h");
  const [active, setActive] = useState<string | undefined>(sections[0]?.id);
  const steps = guide.blocks.reduce((n, b) => n + (b.t === "steps" ? b.items.length : 0), 0);
  const photos = guide.blocks.reduce((n, b) => n + (b.t === "shot" ? 1 : b.t === "shots" ? b.items.length : b.t === "steps" ? b.items.filter((s) => s.shot).length : 0), 0);

  // Sommaire : la partie lue est celle dont le titre a passé le haut du lecteur
  useEffect(() => {
    const scroller = root.current?.parentElement;
    const heads = [...(root.current?.querySelectorAll<HTMLElement>("[data-section]") ?? [])];
    if (!scroller || heads.length < 2) return;
    const onScroll = () => {
      const top = scroller.getBoundingClientRect().top + 72;
      let cur = heads[0].dataset.section;
      for (const el of heads) if (el.getBoundingClientRect().top <= top) cur = el.dataset.section;
      setActive(cur);
    };
    onScroll();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [id]);

  // La partie en cours reste visible dans le sommaire, même quand il dépasse en largeur
  const tabs = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const ul = tabs.current;
    const chip = ul?.querySelector<HTMLElement>(`[data-chip="${active}"]`);
    if (!ul || !chip) return;
    const left = chip.offsetLeft;
    if (left < ul.scrollLeft || left + chip.offsetWidth > ul.scrollLeft + ul.clientWidth) ul.scrollTo({ left: left - 16, behavior: "smooth" });
  }, [active]);

  const go = (sid: string) => {
    const el = root.current?.querySelector(`#g-${sid}`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div ref={root} className="fade-in">
      <header className="border-b border-line bg-[radial-gradient(120%_100%_at_0%_0%,rgba(91,156,255,0.12),transparent_60%)] px-5 pt-6 pb-5 sm:px-8">
        <div className="mx-auto flex max-w-[760px] gap-4">
          <Image src="/pa/logo-pa/logo-pa.png" alt="" width={56} height={56} className="hidden size-14 shrink-0 rounded-full sm:block" priority />
          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] font-semibold tracking-wide text-accent-ink uppercase">Police Academy · {category}</p>
            <h2 className="mt-0.5 text-[22px] leading-tight font-semibold tracking-tight text-text">{title}</h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-text-2">{inline(guide.intro)}</p>
            {(steps > 0 || photos > 0) && (
              <p className="tabular mt-3 flex flex-wrap gap-2 text-[12px] text-text-3">
                {steps > 0 && <span className="rounded-full border border-line px-2.5 py-0.5">{steps} étapes</span>}
                {photos > 0 && <span className="rounded-full border border-line px-2.5 py-0.5">{photos} photo{photos > 1 ? "s" : ""}</span>}
              </p>
            )}
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      </header>

      {sections.length > 1 && (
        <nav aria-label="Sommaire" className="sticky top-0 z-10 border-b border-line bg-panel/95 backdrop-blur">
          <ul ref={tabs} className="relative mx-auto flex max-w-[808px] gap-1.5 overflow-x-auto px-5 py-2 [scrollbar-width:thin] sm:px-6">
            {sections.map((s) => (
              <li key={s.id} className="shrink-0">
                <button
                  type="button"
                  data-chip={s.id}
                  onClick={() => go(s.id)}
                  aria-current={active === s.id ? "true" : undefined}
                  className={cn(
                    "h-9 rounded-lg px-3 text-[13px] whitespace-nowrap transition-colors duration-150",
                    active === s.id ? "bg-accent/15 font-semibold text-text" : "text-text-3 hover:bg-hover hover:text-text",
                  )}
                >
                  {s.text}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="mx-auto max-w-[760px] space-y-4 px-5 py-6 text-[14.5px] leading-relaxed text-text-2 sm:px-8">
        {guide.blocks.map((b, i) => (
          <BlockView key={i} b={b} onZoom={onZoom} onOpen={onOpen} />
        ))}
      </div>
    </div>
  );
}
