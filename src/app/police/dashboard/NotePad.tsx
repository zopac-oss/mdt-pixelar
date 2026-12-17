"use client";

import { useEffect, useRef, useState } from "react";
import { saveDashNote } from "./actions";

/** Bloc-notes : s'enregistre tout seul une seconde après la dernière frappe, et en quittant le champ. */
export function NotePad({ initial, updatedAt }: { initial: string; updatedAt?: string }) {
  const [text, setText] = useState(initial);
  const [state, setState] = useState<"saved" | "dirty" | "saving" | "error">("saved");
  const [at, setAt] = useState(updatedAt);
  const saved = useRef(initial);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const save = async (value: string) => {
    clearTimeout(timer.current);
    if (value === saved.current) return setState("saved");
    setState("saving");
    try {
      const r = await saveDashNote(value);
      saved.current = value;
      setAt(r.at);
      setState("saved");
    } catch {
      setState("error");
    }
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  const label =
    state === "saving" ? "Enregistrement…" : state === "dirty" ? "Modifié" : state === "error" ? "Échec de l'enregistrement, réessayez" : at ? `Enregistré à ${new Date(at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : "Enregistré tout seul";

  return (
    <div className="p-5 pt-1 fit:flex fit:min-h-0 fit:flex-1 fit:flex-col fit:pb-3">
      <label htmlFor="dash-note" className="sr-only">Mes notes</label>
      <textarea
        id="dash-note"
        value={text}
        maxLength={20000}
        rows={5}
        placeholder="Plaques à surveiller, noms entendus, choses à faire pendant le service…"
        onChange={(e) => {
          const v = e.target.value;
          setText(v);
          setState("dirty");
          clearTimeout(timer.current);
          timer.current = setTimeout(() => save(v), 1000);
        }}
        onBlur={() => save(text)}
        className="h-32 w-full resize-none fit:h-auto fit:min-h-0 fit:flex-1 rounded-md [scrollbar-width:none]! [&::-webkit-scrollbar]:hidden border border-line bg-raised px-3 py-2.5 text-[13.5px] leading-relaxed text-text outline-none transition-colors duration-150 placeholder:text-text-3 hover:border-line-strong focus:border-accent focus:bg-panel"
      />
      <p aria-live="polite" className={`mt-1.5 text-[12px] ${state === "error" ? "text-danger" : "text-text-3"}`}>
        {label} · visible de vous seul
      </p>
    </div>
  );
}
