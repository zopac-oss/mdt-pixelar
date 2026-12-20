"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Textarea } from "@/components/form";
import { cn } from "@/lib/cn";

const field = "h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent";

/** Interrogatoire : écriture libre (retranscription) ou saisie en questions / réponses. Pré-rempli pour une modification. */
export function QaField({ summary, qa }: { summary?: string; qa?: { q: string; a: string }[] } = {}) {
  const [mode, setMode] = useState<"free" | "qa">(qa?.length ? "qa" : "free");
  const [rows, setRows] = useState(() => (qa?.length ? qa.map((_, i) => i) : [0]));
  const [next, setNext] = useState(qa?.length || 1);
  return (
    <div className="col-span-full space-y-3">
      <input type="hidden" name="mode" value={mode} />
      <div role="radiogroup" aria-label="Type d'écriture" className="inline-flex gap-1 rounded-md border border-line bg-panel p-0.5">
        {([["free", "Écriture libre"], ["qa", "Questions / réponses"]] as const).map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={mode === v} onClick={() => setMode(v)} className={cn("h-8 rounded-[5px] px-3 text-[12.5px]", mode === v ? "bg-accent-soft text-text" : "text-text-2 hover:text-text")}>
            {l}
          </button>
        ))}
      </div>
      {mode === "free" ? (
        <Textarea label="Retranscription" name="summary" required defaultValue={summary} className="min-h-40" placeholder="Le rapport écrit de l'interrogatoire, tel qu'il s'est déroulé." />
      ) : (
        <div className="space-y-3">
          {rows.map((k, i) => (
            <div key={k} className="grid gap-2 rounded-lg border border-line p-3">
              <div className="flex items-center gap-2">
                <span className="w-6 shrink-0 text-[12.5px] font-semibold text-accent-ink">Q{i + 1}</span>
                <input name="q" required defaultValue={qa?.[k]?.q} aria-label={`Question ${i + 1}`} placeholder="Question de l'agent" className={field} />
                {rows.length > 1 && (
                  <button type="button" aria-label={`Retirer la question ${i + 1}`} onClick={() => setRows((r) => r.filter((x) => x !== k))} className="grid size-8 shrink-0 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-danger">
                    <X aria-hidden className="size-4" />
                  </button>
                )}
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-2.5 w-6 shrink-0 text-[12.5px] font-semibold text-text-2">R{i + 1}</span>
                <textarea name="a" defaultValue={qa?.[k]?.a} aria-label={`Réponse ${i + 1}`} placeholder="Réponse de la personne entendue" className="min-h-16 w-full rounded-md border border-line bg-raised px-3 py-2 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent" />
              </div>
            </div>
          ))}
          <button type="button" onClick={() => { setRows((r) => [...r, next]); setNext((n) => n + 1); }} className="btn btn-ghost h-9">
            <Plus aria-hidden className="size-4" />
            Ajouter une question
          </button>
        </div>
      )}
    </div>
  );
}
