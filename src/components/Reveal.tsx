"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Contenu déplié dans la page au clic (à la place d'une fenêtre pop-up, absente de la tablette en jeu).
 * Le bloc ouvert porte data-open : le parent peut s'élargir avec has-[[data-open]].
 */
export function Reveal({ trigger, label, triggerClass, className, children }: { trigger: ReactNode; label?: string; triggerClass?: string; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={label} title={label} className={cn(triggerClass, open && "text-text")}>
        {trigger}
      </button>
      {open && (
        <div data-open className={className}>
          {children}
        </div>
      )}
    </>
  );
}
