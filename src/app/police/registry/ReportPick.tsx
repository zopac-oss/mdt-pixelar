"use client";

import { useEffect, useRef, useState } from "react";

export type ReportOpt = { value: string; label: string; citizens: string[] };

/** Rapport lié : seulement les rapports du citoyen choisi, le plus récent déjà sélectionné. */
export function ReportPick({ name, label, reports, citizen: fixed, who = "détenu" }: { name: string; label: string; reports: ReportOpt[]; citizen?: string; who?: string }) {
  const box = useRef<HTMLLabelElement>(null);
  const [citizen, setCitizen] = useState(fixed ?? "");
  // Le détenu est choisi dans un autre champ (caché « citizen ») : on suit sa valeur
  useEffect(() => {
    if (fixed) return;
    const form = box.current?.closest("form");
    if (!form) return;
    const read = () => setCitizen((form.querySelector('input[name="citizen"]') as HTMLInputElement | null)?.value ?? "");
    const obs = new MutationObserver(read);
    form.querySelectorAll('input[name="citizen"]').forEach((el) => obs.observe(el, { attributes: true, attributeFilter: ["value"] }));
    form.addEventListener("reset", read);
    return () => {
      obs.disconnect();
      form.removeEventListener("reset", read);
    };
  }, [fixed]);
  const mine = citizen ? reports.filter((r) => r.citizens.includes(citizen)) : [];
  return (
    <label ref={box} className="block space-y-1.5">
      <span className="block text-[13px] font-medium text-text-2">{label}</span>
      <select key={citizen} name={name} defaultValue={mine[0]?.value ?? ""} disabled={!mine.length} className="h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent disabled:opacity-60">
        {mine.length ? (
          <>
            {mine.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
            <option value="">Aucun rapport</option>
          </>
        ) : (
          <option value="">{citizen ? `Aucun rapport pour ce ${who}` : `Choisissez d'abord le ${who}`}</option>
        )}
      </select>
    </label>
  );
}
