"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { DEFAULT_SIGNATURE, SIGNATURE_FONTS, signatureFamily, isSignatureFont } from "@/lib/signature";
import { setMySignatureFont } from "./actions";

/** Choix de la police de signature, avec un aperçu du nom de l'agent dans chaque police. */
export function SignaturePicker({ name, current }: { name: string; current?: string }) {
  const [font, setFont] = useState(isSignatureFont(current) ? current : DEFAULT_SIGNATURE);
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  const [pending, start] = useTransition();

  const choose = (id: string) => {
    const before = font;
    setFont(id as typeof font);
    setMsg({});
    start(async () => {
      const res = await setMySignatureFont(id);
      if (res.error) {
        setFont(before);
        setMsg({ error: res.error });
      } else setMsg({ ok: "Signature enregistrée." });
    });
  };

  return (
    <section className="card mt-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-5 py-4">
        <div>
          <h2 className="text-[15px] font-semibold">Signature</h2>
          <p className="mt-0.5 text-[13px] text-text-2">Police de votre signature sur les documents imprimés (casier judiciaire, convocations…).</p>
        </div>
        <p aria-live="polite" className={cn("text-[12.5px]", msg.error ? "text-danger" : "text-ok")}>
          {pending ? <span className="text-text-3">Enregistrement…</span> : (msg.error ?? msg.ok)}
        </p>
      </header>
      <div role="radiogroup" aria-label="Police de la signature" className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-4">
        {SIGNATURE_FONTS.map((f) => {
          const on = font === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => !on && choose(f.id)}
              disabled={pending}
              className={cn(
                "relative rounded-lg border bg-white px-4 pt-3 pb-2.5 text-left transition-[border-color,box-shadow] duration-150 active:scale-[0.99] disabled:cursor-wait",
                on ? "border-accent shadow-[0_0_0_2px_var(--accent)]" : "border-line hover:border-line-strong",
              )}
            >
              <span className="block truncate text-[24px] leading-[40px] text-[#1b2a4e]" style={{ fontFamily: signatureFamily(f.id) }}>
                {name}
              </span>
              <span className="mt-1 flex items-center justify-between border-t border-[#e3e5ea] pt-1.5 text-[12px] text-[#555]">
                {f.label}
                {on && <Check aria-hidden className="size-3.5 text-accent" />}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
