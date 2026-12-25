"use client";

import { useMemo, useState } from "react";
import { Plus, Search, X } from "lucide-react";

export type PickItem = { id: string; title: string; sub?: string };

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

/**
 * Liste à choix multiples : on tape, on clique « + » pour ajouter. Les choix partent en JSON dans un champ caché.
 * `roles` : chaque choix reçoit une qualité (suspect, témoin…).
 */
export function MultiPick({
  name,
  label,
  items,
  initial = [],
  roles,
  placeholder = "Rechercher…",
}: {
  name: string;
  label: string;
  items: PickItem[];
  initial?: { id: string; role?: string }[];
  roles?: readonly string[];
  placeholder?: string;
}) {
  const [picked, setPicked] = useState(initial);
  const [q, setQ] = useState("");
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const matches = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return items.filter((i) => !picked.some((p) => p.id === i.id) && words.every((w) => norm(`${i.title} ${i.sub ?? ""}`).includes(w))).slice(0, 6);
  }, [q, items, picked]);
  const value = roles ? picked : picked.map((p) => p.id);
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="mb-1.5 text-[13px] font-medium text-text-2">{label}</legend>
      <input type="hidden" name={name} value={JSON.stringify(value)} />
      {picked.length > 0 && (
        <ul className="divide-y divide-line rounded-md border border-line">
          {picked.map((p) => {
            const it = byId.get(p.id);
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-2 px-3 py-1.5">
                <span className="min-w-[min(100%,9rem)] flex-1">
                  <span className="block truncate text-[13.5px] font-medium">{it?.title ?? "Fiche supprimée"}</span>
                  {it?.sub && <span className="block truncate text-[12px] text-text-3">{it.sub}</span>}
                </span>
                {roles && (
                  <select
                    aria-label={`Qualité de ${it?.title ?? ""}`}
                    value={p.role ?? ""}
                    onChange={(e) => setPicked((all) => all.map((x) => (x.id === p.id ? { ...x, role: e.target.value } : x)))}
                    className="h-8 rounded-md border border-line bg-raised px-2 text-[12.5px] outline-none focus:border-accent"
                  >
                    <option value="">Qualité…</option>
                    {roles.map((r) => <option key={r}>{r}</option>)}
                  </select>
                )}
                <button type="button" onClick={() => setPicked((all) => all.filter((x) => x.id !== p.id))} aria-label={`Retirer ${it?.title ?? ""}`} className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-danger">
                  <X aria-hidden className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="rounded-md border border-line">
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={`${label} : ${placeholder}`} className="h-10 w-full bg-transparent pr-3 pl-9 text-[13.5px] outline-none placeholder:text-text-3" />
        </div>
        {q.trim() && (
          <ul className="max-h-48 divide-y divide-line overflow-y-auto border-t border-line">
            {matches.length ? (
              matches.map((i) => (
                <li key={i.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setPicked((all) => [...all, { id: i.id }]);
                      setQ("");
                    }}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-hover"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px]">{i.title}</span>
                      {i.sub && <span className="block truncate text-[12px] text-text-3">{i.sub}</span>}
                    </span>
                    <Plus aria-hidden className="size-4 text-accent-ink" />
                  </button>
                </li>
              ))
            ) : (
              <li className="px-3 py-2.5 text-[12.5px] text-text-3">Aucun résultat.</li>
            )}
          </ul>
        )}
      </div>
    </fieldset>
  );
}
