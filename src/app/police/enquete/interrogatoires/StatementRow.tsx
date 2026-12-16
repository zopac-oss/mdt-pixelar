"use client";

import { useRef } from "react";
import { Eye, Link2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import { linkStatementGroup } from "../actions";

/** Colonne « Groupe » : le groupuscule lié, ou « Lier » pour en choisir un. */
export function GroupCell({ statement, groupId, groups }: { statement: string; groupId?: string; groups: { id: string; name: string; color: string }[] }) {
  const form = useRef<HTMLFormElement>(null);
  const g = groups.find((x) => x.id === groupId);
  return (
    <form ref={form} action={linkStatementGroup} className="relative inline-flex items-center">
      <input type="hidden" name="statement" value={statement} />
      {g ? (
        <span className="pointer-events-none inline-flex items-center gap-2 text-[13px]">
          <span aria-hidden className="size-2 rounded-full ring-1 ring-white/15" style={{ background: g.color }} />
          {g.name}
        </span>
      ) : (
        <span className="pointer-events-none inline-flex items-center gap-1.5 text-[12.5px] text-text-3">
          <Link2 aria-hidden className="size-3.5" /> Lier
        </span>
      )}
      {/* Le menu invisible couvre l'étiquette : un clic l'ouvre, le choix enregistre */}
      <select
        key={groupId ?? ""}
        name="group"
        defaultValue={groupId ?? ""}
        aria-label="Groupuscule lié"
        onChange={() => form.current?.requestSubmit()}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="">— Aucun —</option>
        {groups.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
    </form>
  );
}

export function ViewStatement({ title, meta, text }: { title: string; meta: string; text: string }) {
  return (
    <Modal title={title} subtitle={meta} width={620} triggerLabel="Voir l'interrogatoire" triggerClass="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text" trigger={<Eye aria-hidden className="size-4" />}>
      <p className="text-[13.5px] leading-relaxed whitespace-pre-line text-text-2">{text}</p>
    </Modal>
  );
}
