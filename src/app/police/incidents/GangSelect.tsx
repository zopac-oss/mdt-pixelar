"use client";

import { useRef } from "react";
import { CitizenCombo } from "@/components/CitizenCombo";
import { addGang } from "./actions";

/** On tape le nom du groupe, on le choisit dans la liste : il est ajouté aussitôt. */
export function GangSelect({ incident, groups }: { incident: string; groups: { id: string; label: string }[] }) {
  const form = useRef<HTMLFormElement>(null);
  const pick = useRef<HTMLInputElement>(null);
  return (
    <form ref={form} action={addGang}>
      <input type="hidden" name="incident" value={incident} />
      <input ref={pick} type="hidden" name="gang" />
      <CitizenCombo
        label="Ajouter un gang"
        hideLabel
        name="_"
        citizens={groups.map((g) => ({ id: g.id, name: g.label }))}
        placeholder="Tapez le nom du groupe…"
        emptyText="Aucun groupe actif trouvé."
        onPick={(g) => {
          if (pick.current) pick.current.value = g.id;
          form.current?.requestSubmit();
        }}
      />
    </form>
  );
}
