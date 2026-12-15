"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { FormMessage, SubmitButton } from "./form";

export type ActionState = { error?: string; ok?: string };

/** Formulaire relié à une action serveur : message d'erreur ou de succès, remise à zéro au besoin. */
export function ActionForm({
  action,
  children,
  submit,
  className,
  reset = false,
  danger = false,
  footer,
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  children: ReactNode;
  submit?: string;
  /** Boutons à la place du bouton d’envoi par défaut (ex. deux décisions). */
  footer?: ReactNode;
  className?: string;
  reset?: boolean;
  danger?: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (reset && state.ok) ref.current?.reset();
  }, [state, reset]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {(state.error || state.ok) && (
        <div className="mt-4">
          <FormMessage state={state} />
        </div>
      )}
      <div className="mt-4">
        {footer ?? <SubmitButton className={danger ? "btn-danger" : undefined}>{submit}</SubmitButton>}
      </div>
    </form>
  );
}
