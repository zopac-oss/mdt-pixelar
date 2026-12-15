"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Bouton d'une action qui écrira en base plus tard. Pour l'instant il affiche
 * un message clair au lieu de ne rien faire.
 */
export function NoticeButton({
  children,
  message = "Visuel seulement : l'enregistrement arrive avec la base de données.",
  variant = "ghost",
  className,
}: {
  children: ReactNode;
  message?: string;
  variant?: "primary" | "ghost" | "danger";
  className?: string;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(false), 3200);
    return () => clearTimeout(t);
  }, [shown]);

  return (
    <>
      <button
        type="button"
        onClick={() => setShown(true)}
        className={cn(
          "btn",
          variant === "primary" && "btn-primary",
          variant === "ghost" && "btn-ghost",
          variant === "danger" && "border border-danger/40 text-danger hover:bg-danger-soft",
          className,
        )}
      >
        {children}
      </button>
      {shown && <Toast>{message}</Toast>}
    </>
  );
}

export function Toast({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="toast fixed right-6 bottom-6 z-50 max-w-sm rounded-[var(--radius)] border border-line-strong bg-raised px-4 py-3 text-[13.5px] text-text shadow-[0_16px_40px_-12px_rgba(0,0,0,0.7)]"
    >
      {children}
    </div>
  );
}
