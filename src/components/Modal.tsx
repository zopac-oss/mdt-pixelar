"use client";

import { useCallback, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Fenêtre (dialog natif) ouverte par un bouton. `children` peut être une fonction
 * qui reçoit `close`, pour refermer après un enregistrement.
 */
export function Modal({
  trigger,
  triggerClass = "btn btn-primary",
  triggerLabel,
  title,
  subtitle,
  width = 520,
  children,
}: {
  trigger: ReactNode;
  triggerClass?: string;
  /** Nom accessible du bouton quand il ne contient qu'une icône. */
  triggerLabel?: string;
  title: string;
  subtitle?: string;
  width?: number;
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  // L'élément est gardé en état (pas en ref) : `close` peut être passé aux enfants pendant le rendu
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const close = useCallback(() => dialog?.close(), [dialog]);
  return (
    <>
      <button type="button" onClick={() => dialog?.showModal()} aria-haspopup="dialog" aria-label={triggerLabel} title={triggerLabel} className={triggerClass}>
        {trigger}
      </button>
      <dialog
        ref={setDialog}
        aria-label={title}
        style={{ width: `min(${width}px, calc(100vw - 24px))` }}
        className="m-auto max-h-[calc(100dvh-32px)] overflow-y-auto rounded-2xl border border-line-strong bg-panel p-0 text-left text-text shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop:bg-black/60"
      >
        <div className="flex items-start gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-semibold">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[12.5px] text-text-3">{subtitle}</p>}
          </div>
          <button type="button" onClick={close} aria-label="Fermer" className="grid size-8 place-items-center rounded-full text-text-3 hover:bg-hover hover:text-text">
            <X aria-hidden className="size-4" />
          </button>
        </div>
        <div className="p-5">{typeof children === "function" ? children(close) : children}</div>
      </dialog>
    </>
  );
}

/** Pied de fenêtre : Annuler + action principale. */
export function ModalActions({ onCancel, children, className }: { onCancel: () => void; children: ReactNode; className?: string }) {
  return (
    <div className={cn("-mx-5 -mb-5 mt-5 flex items-center justify-end gap-2 border-t border-line px-5 py-3.5", className)}>
      <button type="button" onClick={onCancel} className="btn btn-ghost">Annuler</button>
      {children}
    </div>
  );
}
