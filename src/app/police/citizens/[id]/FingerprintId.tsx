"use client";

import { useId, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { setFingerprintId } from "../actions";

/**
 * Case « Identifiant empreinte » des coordonnées, tant que rien n'est enregistré.
 * Une fois enregistré, la page l'affiche en texte comme les autres infos ; il se corrige dans « Modifier la fiche ».
 */
export function FingerprintId({ citizenId }: { citizenId: string }) {
  const id = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const next = text.trim();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!next) return;
        start(async () => {
          try {
            setError((await setFingerprintId(citizenId, next)).error);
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
        {next && (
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
