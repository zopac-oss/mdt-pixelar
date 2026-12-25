"use client";

import { useId, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { setFingerprintId } from "../actions";

/** Case « Identifiant empreinte » des coordonnées : s'écrit directement dans la fiche, avec un bouton pour enregistrer. */
export function FingerprintId({ citizenId, value = "" }: { citizenId: string; value?: string }) {
  const id = useId();
  const [text, setText] = useState(value);
  const [saved, setSaved] = useState(value);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const next = text.trim();
  const dirty = next !== saved;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!dirty) return;
        start(async () => {
          try {
            const res = await setFingerprintId(citizenId, next);
            setError(res.error);
            if (!res.error) {
              setSaved(next);
              setText(next);
            }
          } catch {
            setError("L'identifiant n'a pas été enregistré, réessayez.");
          }
        });
      }}
    >
      <label htmlFor={id} className="text-[12.5px] text-text-3">Identifiant empreinte</label>
      <div className="mt-1 flex gap-2">
        <input
          id={id}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={40}
          disabled={pending}
          autoComplete="off"
          spellCheck={false}
          placeholder="Ex. #09430"
          className="tabular h-10 w-full min-w-0 max-w-64 rounded-md border border-line bg-raised px-3 text-[14.5px] outline-none transition-colors duration-150 placeholder:text-text-3 hover:border-line-strong focus:border-accent focus:bg-panel disabled:opacity-50"
        />
        {dirty && (
          <button type="submit" disabled={pending} className="btn btn-primary h-10 shrink-0">
            <Check aria-hidden className="size-4" />
            {pending ? "Enregistrement…" : "Enregistrer"}
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-1.5 text-[12.5px] text-danger">{error}</p>}
    </form>
  );
}
