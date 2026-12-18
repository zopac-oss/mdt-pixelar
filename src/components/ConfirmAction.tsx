"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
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
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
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
      className={cn(className ?? (danger ? "btn btn-danger" : "btn btn-ghost"), armed && "btn btn-danger", "disabled:opacity-60")}
    >
      {armed ? "Confirmer ?" : children}
    </button>
  );
}
