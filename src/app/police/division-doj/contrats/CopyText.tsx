"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copie le texte du contrat dans le presse-papiers. */
export function CopyText({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        window.setTimeout(() => setDone(false), 1800);
      }}
      className="btn btn-ghost"
    >
      {done ? <Check aria-hidden className="size-4 text-ok" /> : <Copy aria-hidden className="size-4" />}
      {done ? "Texte copié" : "Copier le texte"}
    </button>
  );
}
