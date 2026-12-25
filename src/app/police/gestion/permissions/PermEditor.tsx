"use client";

import { useActionState, useState } from "react";
import { Check, Lock, Minus, X } from "lucide-react";
import { FormMessage, SubmitButton } from "@/components/form";
import { cn } from "@/lib/cn";
import { savePerms, type GestionState } from "../actions";

type Level = "view" | "use" | "create" | "edit" | "admin";
type Rule = Partial<Record<Level, 0 | 1>>;
export type PermLevel = { id: Level; label: string; hint: string };
export type PermGroup = {
  label: string;
  open: boolean;
  items: { href: string; label: string; who: string; locked: boolean; /** Écriture fixée par division : seul « Utiliser » se règle. */ fixed?: boolean; defaults: Record<Level, boolean | null> }[];
};

/** Un niveau : refusé, règle habituelle (barre oblique), permis. */
function Cell({ value, fallback, locked, lockText = "Toujours permis", label, onChange }: { value?: 0 | 1; fallback: boolean | null; locked: boolean; lockText?: string; label: string; onChange: (v?: 0 | 1) => void }) {
  if (locked)
    return (
      <span title={lockText} className="grid h-8 w-[84px] place-items-center text-text-3">
        <Lock size={13} aria-hidden />
        <span className="sr-only">{label} : {lockText.toLowerCase()}</span>
      </span>
    );
  const opts = [
    { v: 0 as const, icon: X, on: "bg-danger-soft text-danger", t: "Refusé" },
    { v: undefined, icon: Minus, on: "bg-raised text-text", t: `Règle habituelle (${fallback === null ? "selon division ou rôle" : fallback ? "permis" : "refusé"})` },
    { v: 1 as const, icon: Check, on: "bg-ok-soft text-ok", t: "Permis" },
  ];
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-md border border-line bg-panel p-0.5">
      {opts.map((o) => {
        const active = value === o.v;
        return (
          <button
            key={o.t}
            type="button"
            role="radio"
            aria-checked={active}
            title={o.t}
            onClick={() => onChange(o.v)}
            className={cn(
              "relative grid h-7 w-6 place-items-center rounded-[5px] transition-colors duration-150",
              active ? o.on : "text-text-3 hover:text-text",
            )}
          >
            <o.icon size={13} strokeWidth={2.4} aria-hidden />
            {/* Sur la barre : le petit point dit ce que donne la règle habituelle */}
            {o.v === undefined && active && fallback !== null && (
              <span aria-hidden className={cn("absolute right-0.5 bottom-0.5 size-1.5 rounded-full", fallback ? "bg-ok" : "bg-danger")} />
            )}
            <span className="sr-only">{o.t}</span>
          </button>
        );
      })}
    </div>
  );
}

export function PermEditor({ grade, groups, levels, initial }: { grade: string; groups: PermGroup[]; levels: PermLevel[]; initial: Record<string, Rule> }) {
  const [state, action] = useActionState<GestionState, FormData>(savePerms, {});
  const [rules, setRules] = useState(initial);
  const set = (href: string, level: Level, v?: 0 | 1) =>
    setRules((r) => {
      const row = { ...(r[href] ?? {}) };
      if (v === undefined) delete row[level];
      else row[level] = v;
      return { ...r, [href]: row };
    });
  const count = Object.values(rules).reduce((n, r) => n + Object.keys(r).length, 0);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="grade" value={grade} />
      {Object.entries(rules).flatMap(([h, r]) => Object.entries(r).map(([l, v]) => <input key={`${h}:${l}`} type="hidden" name={`r:${h}:${l}`} value={String(v)} />))}
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-text-2">
        <span className="flex items-center gap-1.5"><X size={13} className="text-danger" aria-hidden /> Refusé</span>
        <span className="flex items-center gap-1.5"><Minus size={13} aria-hidden /> Règle habituelle (le point vert ou rouge dit ce qu&apos;elle donne)</span>
        <span className="flex items-center gap-1.5"><Check size={13} className="text-ok" aria-hidden /> Permis</span>
      </p>
      {groups.map((g) => (
        <section key={g.label} className="card @container/stack relative">
          <table className="@max-[660px]/stack:stacked-grid w-full text-[13px]">
            <caption className="border-b border-line px-5 py-3 text-left text-[13px] font-semibold">
              {g.label}
              {g.open && <span className="ml-2 text-[12px] font-normal text-text-3">Ouvert à tous : « Voir » ne se ferme pas.</span>}
            </caption>
            <thead>
              <tr className="border-b border-line text-[11.5px] tracking-wide text-text-3 uppercase">
                <th scope="col" className="py-2 pl-5 text-left font-semibold">Page</th>
                {levels.map((l) => (
                  <th key={l.id} scope="col" title={l.hint} className="px-1 py-2 font-semibold">{l.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {g.items.map((i) => (
                <tr key={i.href}>
                  <th scope="row" className="py-2.5 pr-3 pl-5 text-left font-normal">
                    <span className="block text-[13.5px] font-medium">{i.label}</span>
                    <span className="block text-[12px] text-text-3">Règle habituelle : {i.who}</span>
                  </th>
                  {levels.map((l) => (
                    <td key={l.id} data-label={l.label} className="px-1 py-2.5">
                      <div className="flex justify-center">
                        <Cell
                          label={`${l.label} : ${i.label}`}
                          value={rules[i.href]?.[l.id]}
                          fallback={i.defaults[l.id]}
                          locked={(l.id === "view" && i.locked) || (!!i.fixed && l.id !== "view" && l.id !== "use")}
                          lockText={l.id === "view" ? "Toujours permis" : i.defaults[l.id] === null ? "Réservé à la division, quel que soit le grade" : "Refusé à tous, quel que soit le grade"}
                          onChange={(v) => set(i.href, l.id, v)}
                        />
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      <div className="sticky bottom-3 z-[2] flex flex-wrap items-center justify-end gap-3 rounded-[12px] border border-line bg-panel/95 px-4 py-3 backdrop-blur">
        <div className="mr-auto min-w-0 text-[13px]">
          <FormMessage state={state} />
          {!state.error && !state.ok && <span className="text-text-2">{count ? `${count} réglage${count > 1 ? "s" : ""} pour les ${grade}.` : "Tout suit les règles habituelles."}</span>}
        </div>
        <button type="button" onClick={() => setRules({})} className="btn btn-ghost h-10">Réglages par défaut</button>
        <SubmitButton>Enregistrer</SubmitButton>
      </div>
    </form>
  );
}
