"use client";

import { useActionState, useState } from "react";
import { Lock } from "lucide-react";
import { FormMessage, SubmitButton } from "@/components/form";
import { cn } from "@/lib/cn";
import { savePerms, type GestionState } from "../actions";

export type PermGroup = { label: string; items: { href: string; label: string; who: string; locked: boolean }[] };

/** Les pages du menu pour un grade : ouverte (règle habituelle) ou fermée. */
export function PermEditor({ grade, groups, closed }: { grade: string; groups: PermGroup[]; closed: string[] }) {
  const [state, action] = useActionState<GestionState, FormData>(savePerms, {});
  const [shut, setShut] = useState(() => new Set(closed));
  const flip = (href: string, close: boolean) =>
    setShut((s) => {
      const n = new Set(s);
      if (close) n.add(href);
      else n.delete(href);
      return n;
    });

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="grade" value={grade} />
      {[...shut].map((h) => <input key={h} type="hidden" name="closed" value={h} />)}
      {groups.map((g) => (
        <section key={g.label} className="card overflow-hidden">
          <h3 className="border-b border-line px-5 py-3 text-[13px] font-semibold">{g.label}</h3>
          <ul className="divide-y divide-line">
            {g.items.map((i) => {
              const off = shut.has(i.href);
              return (
                <li key={i.href} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-[13.5px] font-medium", off && "text-text-3 line-through")}>{i.label}</p>
                    <p className="text-[12px] text-text-3">Règle habituelle : {i.who}</p>
                  </div>
                  {i.locked ? (
                    <span className="flex items-center gap-1.5 text-[12px] text-text-3">
                      <Lock size={13} aria-hidden /> Toujours ouverte
                    </span>
                  ) : (
                    <div role="radiogroup" aria-label={`Accès à ${i.label}`} className="flex rounded-md border border-line bg-raised p-0.5">
                      {[
                        { v: false, l: "Ouverte" },
                        { v: true, l: "Fermée" },
                      ].map((o) => (
                        <button
                          key={o.l}
                          type="button"
                          role="radio"
                          aria-checked={off === o.v}
                          onClick={() => flip(i.href, o.v)}
                          className={cn(
                            "h-7 rounded-[6px] px-3 text-[12.5px] transition-colors duration-150",
                            off === o.v ? (o.v ? "bg-danger-soft font-medium text-text" : "bg-accent-soft font-medium text-text") : "text-text-2 hover:text-text",
                          )}
                        >
                          {o.l}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <div className="sticky bottom-3 z-[2] flex flex-wrap items-center justify-end gap-3 rounded-[12px] border border-line bg-panel/95 px-4 py-3 backdrop-blur">
        <div className="mr-auto min-w-0 text-[13px]">
          <FormMessage state={state} />
          {!state.error && !state.ok && (
            <span className="text-text-2">
              {shut.size ? `${shut.size} page${shut.size > 1 ? "s" : ""} fermée${shut.size > 1 ? "s" : ""} aux ${grade}.` : "Aucune page fermée."}
            </span>
          )}
        </div>
        <button type="button" onClick={() => setShut(new Set())} className="btn btn-ghost h-10">
          Tout rouvrir
        </button>
        <SubmitButton>Enregistrer</SubmitButton>
      </div>
    </form>
  );
}
