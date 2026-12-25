"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, Hospital, Lock } from "lucide-react";
import { cn } from "@/lib/cn";
import type { HeldPlace } from "@/lib/data/types";
import { setCitizenHeld } from "../actions";

/** Cases « en cellule » et « à l'hôpital » : un clic signale, un second clic sur la même case retire. */
export function HeldPicker({ id, place, detail }: { id: string; place?: HeldPlace; detail?: string }) {
  const [current, setCurrent] = useOptimistic<HeldPlace | undefined>(place);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const toggle = (p: HeldPlace) =>
    start(async () => {
      const next = current === p ? null : p;
      setCurrent(next ?? undefined);
      try {
        setError((await setCitizenHeld(id, next)).error);
      } catch {
        setError("Le signalement n'a pas été enregistré, réessayez.");
      }
    });

  const box = (p: HeldPlace, label: string) => {
    const on = current === p;
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={on}
        aria-label={p}
        disabled={pending}
        onClick={() => toggle(p)}
        className={cn(
          "inline-flex h-10 items-center gap-2.5 rounded-md border px-3.5 text-[13.5px] transition-colors duration-150",
          on ? "border-warn/50 bg-warn-soft font-medium text-text" : "border-line-strong bg-raised text-text-2 hover:text-text",
        )}
      >
        <span aria-hidden className={cn("grid size-[18px] shrink-0 place-items-center rounded-[5px] border", on ? "border-warn bg-warn text-bg" : "border-text-3")}>
          {on && <Check className="size-3.5" strokeWidth={3} />}
        </span>
        {label}
      </button>
    );
  };

  return (
    <section aria-label="Cellules et hôpital" className="card space-y-3 px-4 py-3.5">
      <div>
        <p className="mb-2 flex items-center gap-2 text-[13px] text-text-2">
          <Lock aria-hidden className="size-4" /> En cellule
        </p>
        <div className="grid">{box("Cellules Mission Row", "Poste de Mission Row")}</div>
      </div>
      <div>
        <p className="mb-2 flex items-center gap-2 text-[13px] text-text-2">
          <Hospital aria-hidden className="size-4" /> À l&apos;hôpital
        </p>
        <div className="grid grid-cols-2 gap-2">
          {box("Hôpital Sud", "Sud")}
          {box("Hôpital Nord", "Nord")}
        </div>
      </div>
      {current && current === place && detail && <p className="text-[12.5px] text-text-3">{detail}</p>}
      {error && <p role="alert" className="text-[12.5px] text-danger">{error}</p>}
    </section>
  );
}
