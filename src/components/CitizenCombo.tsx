"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

type Citizen = { id: string; name: string };

/** Sans accents ni majuscules, pour chercher « eleonore » et trouver « Éléonore ». */
const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

/**
 * Champ citoyen : on tape une partie du nom, la liste propose les citoyens recensés,
 * on choisit (clic, ou flèches + Entrée). L'identifiant part dans un champ caché `name`.
 */
export function CitizenCombo({
  label,
  name,
  citizens,
  placeholder = "Tapez un nom…",
  emptyText = "Aucun citoyen trouvé.",
  onPick,
  hideLabel,
  defaultId,
  freeName,
  required,
}: {
  /** Nom du champ caché qui reçoit le nom, choisi ou écrit à la main : accepte une personne non recensée. */
  freeName?: string;
  /** Affiche l'astérisque ; avec `freeName`, le navigateur refuse aussi l'envoi d'un champ vide. */
  required?: boolean;
  /** Citoyen déjà choisi (modification). */
  defaultId?: string;
  label: string;
  name: string;
  citizens: Citizen[];
  placeholder?: string;
  emptyText?: string;
  /** Recherche « pour ajouter » : appelé au choix, le champ se vide ensuite. */
  onPick?: (c: Citizen) => void;
  hideLabel?: boolean;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Citizen | null>(() => citizens.find((c) => c.id === defaultId) ?? null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);

  const adding = !!onPick;
  const matches = useMemo(() => {
    const q = norm(query);
    if (!q) return adding ? [] : citizens.slice(0, 8);
    const words = q.split(/\s+/);
    return citizens.filter((c) => words.every((w) => norm(c.name).includes(w))).slice(0, 8);
  }, [query, citizens, adding]);

  // Le formulaire est vidé après un ajout : on vide aussi ce champ
  useEffect(() => {
    const form = box.current?.closest("form");
    if (!form) return;
    const reset = () => {
      setPicked(null);
      setQuery("");
      setOpen(false);
    };
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, []);

  const choose = (c: Citizen) => {
    if (onPick) {
      onPick(c);
      setQuery("");
      setOpen(false);
      return;
    }
    setPicked(c);
    setQuery("");
    setOpen(false);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, matches.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && open) {
      e.preventDefault(); // ne pas envoyer le formulaire en choisissant
      if (matches[active]) choose(matches[active]);
      else if (freeName) setOpen(false);
    } else if (e.key === "Escape") setOpen(false);
  };

  return (
    <div ref={box} className="relative grid grid-cols-1 content-start gap-1.5">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "block text-[13px] font-medium text-text-2"}>
        {label}
        {required && <span aria-hidden className="text-danger"> *</span>}
      </label>
      <input type="hidden" name={name} value={picked?.id ?? ""} />
      {freeName && <input type="hidden" name={freeName} value={picked?.name ?? query.trim()} />}
      {picked ? (
        <div className="flex h-10 items-center gap-2 rounded-md border border-accent bg-accent-soft px-3 text-[13.5px]">
          <span className="min-w-0 flex-1 truncate font-medium">{picked.name}</span>
          <button
            type="button"
            onClick={() => {
              setPicked(null);
              requestAnimationFrame(() => input.current?.focus());
            }}
            aria-label={`Retirer ${picked.name}`}
            className="grid size-6 place-items-center rounded text-text-2 hover:bg-hover hover:text-text"
          >
            <X aria-hidden className="size-3.5" />
          </button>
        </div>
      ) : (
        <input
          ref={input}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `${listId}-${matches[active].id}` : undefined}
          autoComplete="off"
          required={required && !!freeName}
          value={query}
          placeholder={placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKey}
          className="h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent"
        />
      )}
      {open && !picked && (!onPick || query.trim()) && (
        <ul id={listId} role="listbox" className="pop-in absolute top-full right-0 left-0 z-40 mt-1 max-h-64 overflow-y-auto rounded-lg border border-line-strong bg-panel py-1 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.7)]">
          {matches.length ? (
            matches.map((c, i) => (
              <li
                key={c.id}
                id={`${listId}-${c.id}`}
                role="option"
                aria-selected={i === active}
                // mousedown : avant que le champ perde le focus et ferme la liste
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(c);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn("cursor-pointer px-3 py-2 text-[13.5px]", i === active ? "bg-hover text-text" : "text-text-2")}
              >
                {c.name}
              </li>
            ))
          ) : (
            <li className="px-3 py-2 text-[13px] text-text-3">{emptyText}</li>
          )}
        </ul>
      )}
    </div>
  );
}
