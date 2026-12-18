"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/cn";

/**
 * Bouton qui lance une action serveur. Avec `ask`, un premier clic demande confirmation dans le bouton lui-même
 * (« Confirmer ? »), un second clic lance l'action : `confirm()` ne s'affiche pas dans la tablette en jeu.
 */
export function ConfirmAction({
  action,
  ask,
  children,
  label,
  className,
  danger,
}: {
  action: () => Promise<unknown>;
  ask?: string;
  children: ReactNode;
  /** Nom accessible quand le bouton n'a qu'une icône. */
  label?: string;
  className?: string;
  danger?: boolean;
}) {
  const [pending, start] = useTransition();
  const [armed, setArmed] = useArmed();
  return (
    <button
      type="button"
      aria-label={armed ? ask : label}
      title={armed ? ask : label}
      disabled={pending}
      onClick={() => {
        if (ask && !armed) return setArmed(true);
        setArmed(false);
        start(async () => void (await action()));
      }}
      className={cn(className ?? (danger ? "btn btn-danger" : "btn btn-ghost"), armed && ARMED, "disabled:opacity-60")}
    >
      {armed ? "Confirmer ?" : children}
    </button>
  );
}

/** Le bouton armé s'élargit pour lire « Confirmer ? », même quand c'est un petit bouton icône. */
const ARMED = "btn btn-danger min-w-max whitespace-nowrap px-2.5 text-[12.5px]";

/** Premier clic d'une confirmation : revient à l'état normal au bout de 4 s. */
export function useArmed() {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return [armed, setArmed] as const;
}

/**
 * Bouton d'envoi d'un `<form action>` à deux clics : le premier affiche « Confirmer ? », le second envoie le formulaire.
 * Remplace `onSubmit={() => confirm(...)}`, qui ne s'affiche pas dans la tablette en jeu.
 */
export function ConfirmSubmit({ ask, label, className, children }: { ask: string; label: string; className?: string; children: ReactNode }) {
  const [armed, setArmed] = useArmed();
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      aria-label={armed ? ask : label}
      title={armed ? ask : label}
      disabled={pending}
      onClick={(e) => {
        if (armed) return setArmed(false);
        e.preventDefault();
        setArmed(true);
      }}
      className={cn(className ?? "btn btn-danger", armed && ARMED, "disabled:opacity-60")}
    >
      {armed ? "Confirmer ?" : children}
    </button>
  );
}