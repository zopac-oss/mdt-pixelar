"use client";

import { useRef } from "react";

/** Case à cocher enregistrée dès le clic (partage avec l'autre service). */
export function AutoCheck({ action, incident, name, checked, disabled, label }: { action: (form: FormData) => Promise<void>; incident: string; name: string; checked: boolean; disabled?: boolean; label: string }) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="grid size-9 shrink-0 place-items-center">
      <input type="hidden" name="incident" value={incident} />
      <input
        key={String(checked)}
        type="checkbox"
        name={name}
        defaultChecked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={() => form.current?.requestSubmit()}
        className="size-5 cursor-pointer accent-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
      />
    </form>
  );
}
