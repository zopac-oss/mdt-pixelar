"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, User, Car, Crosshair, FileText, CornerDownLeft } from "lucide-react";
import type { SearchHit } from "@/lib/data";
import { cn } from "@/lib/cn";

const ICONS = { Citoyen: User, Véhicule: Car, Arme: Crosshair, Rapport: FileText } as const;
const ORDER: SearchHit["kind"][] = ["Citoyen", "Véhicule", "Arme", "Rapport"];

/** Met en gras la partie tapée. */
function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (q.length < 2) return <>{text}</>;
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const i = norm(text).indexOf(norm(q));
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-transparent font-semibold text-text">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

export function GlobalSearch() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ q: string; hits: SearchHit[] }>({ q: "", hits: [] });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  // Ctrl+K ou / : aller à la recherche
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest("input, textarea, [contenteditable]");
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Recherche 0,3 s après la dernière lettre (tâche 179)
  const q = query.trim();
  useEffect(() => {
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const data = (await res.json()) as { hits: SearchHit[] };
        setResult({ q, hits: data.hits });
        setActive(0);
      } catch {
        /* recherche annulée */
      }
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);
  const hits = useMemo(() => (q.length >= 2 ? result.hits : []), [q, result.hits]);
  const loading = q.length >= 2 && result.q !== q;

  // La page est mise en veille quand on change de route : on ferme la liste
  useLayoutEffect(() => () => setOpen(false), []);

  const grouped = useMemo(
    () =>
      ORDER.map((kind) => ({ kind, items: hits.filter((h) => h.kind === kind) })).filter(
        (g) => g.items.length,
      ),
    [hits],
  );
  const flat = grouped.flatMap((g) => g.items);
  const showList = open && query.trim().length >= 2;

  function go(href: string) {
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
    router.push(href);
  }
  const seeAll = () => go(`/police/search?q=${encodeURIComponent(query.trim())}`);

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, flat.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active < flat.length && flat[active]) go(flat[active].href);
      else if (query.trim().length >= 2) seeAll();
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  }

  let index = -1;
  return (
    <div className="relative w-full">
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-3" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls="global-search-list"
          aria-label="Recherche globale"
          placeholder="Rechercher un citoyen, une plaque, un rapport…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          className="h-11 w-full rounded-full border border-line bg-panel pr-4 pl-10 sm:pr-16 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.7)] text-[13.5px] text-ellipsis text-text placeholder:text-text-3 transition-colors duration-150 outline-none hover:border-line-strong focus:border-accent focus:bg-panel [&::-webkit-search-cancel-button]:hidden"
        />
        <kbd className="pointer-events-none absolute hidden sm:block top-1/2 right-3.5 -translate-y-1/2 rounded-md border border-line-strong px-1.5 py-0.5 font-mono text-[11px] text-text-3">
          Ctrl K
        </kbd>
      </div>

      {showList && (
        <div
          id="global-search-list"
          role="listbox"
          className="pop-in absolute top-[calc(100%+6px)] right-0 left-0 z-50 max-sm:fixed max-sm:inset-x-3 max-sm:top-[var(--topbar-h)] overflow-hidden rounded-xl border border-line-strong bg-panel shadow-[0_16px_40px_-12px_rgba(0,0,0,0.7)]"
        >
          {loading && !hits.length ? (
            <p className="px-4 py-3.5 text-[13px] text-text-3">Recherche…</p>
          ) : !hits.length ? (
            <p className="px-4 py-3.5 text-[13px] text-text-2">Aucun résultat pour « {query.trim()} ».</p>
          ) : (
            <div className="max-h-[min(420px,calc(100dvh-var(--topbar-h)-64px))] overflow-y-auto py-1.5">
              {grouped.map((g) => (
                <div key={g.kind} className="py-1">
                  <p className="px-4 pt-1 pb-1 text-[12px] font-medium text-text-3">{g.kind}s</p>
                  {g.items.map((h) => {
                    index++;
                    const i = index;
                    const Icon = ICONS[h.kind];
                    return (
                      <button
                        key={h.kind + h.id}
                        type="button"
                        role="option"
                        aria-selected={active === i}
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActive(i)}
                        onClick={() => go(h.href)}
                        className={cn(
                          "flex w-full items-center gap-3 px-4 py-2 text-left",
                          active === i && "bg-hover",
                        )}
                      >
                        {h.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={h.photo} alt="" className="size-8 shrink-0 rounded-full object-cover" />
                        ) : (
                          <span className={cn("grid size-8 shrink-0 place-items-center bg-raised text-text-2", h.kind === "Citoyen" ? "rounded-full" : "rounded-md")}>
                            <Icon aria-hidden className="size-[15px]" />
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className={cn("block truncate text-[13.5px] text-text-2", h.kind !== "Citoyen" && h.kind !== "Rapport" && "font-mono")}>
                            <Highlight text={h.title} query={query} />
                          </span>
                          <span className="block truncate text-[12px] text-text-3">{h.detail}</span>
                        </span>
                        {active === i && <CornerDownLeft aria-hidden className="size-3.5 text-text-3" />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(flat.length)}
            onClick={seeAll}
            className={cn(
              "flex w-full items-center justify-between border-t border-line px-4 py-2.5 text-[13px] text-accent-ink",
              active === flat.length && "bg-hover",
            )}
          >
            Voir tous les résultats
            <span className="text-[12px] text-text-3">Entrée</span>
          </button>
        </div>
      )}
    </div>
  );
}
