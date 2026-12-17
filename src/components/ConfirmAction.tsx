"use client";

import { useTransition, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Bouton qui lance une action serveur, après confirmation si `ask` est donné. */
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
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={pending}
      onClick={() => (!ask || confirm(ask)) && start(async () => void (await action()))}
      className={cn(className ?? (danger ? "btn btn-danger" : "btn btn-ghost"), "disabled:opacity-60")}
    >
      {children}
    </button>
  );
}
