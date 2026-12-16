"use client";

import { useRef } from "react";
import { addGang } from "./actions";

/** « — Ajouter un gang — » : le choix enregistre aussitôt. */
export function GangSelect({ incident, groups }: { incident: string; groups: { id: string; label: string }[] }) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={addGang}>
      <input type="hidden" name="incident" value={incident} />
      <select
        name="gang"
        defaultValue=""
        aria-label="Ajouter un gang"
        onChange={() => form.current?.requestSubmit()}
        className="h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent"
      >
        <option value="">— Ajouter un gang —</option>
        {groups.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
      </select>
    </form>
  );
}
