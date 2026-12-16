"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-md border border-line bg-raised px-3 text-[13.5px] text-text outline-none transition-colors duration-150 placeholder:text-text-3 hover:border-line-strong focus:border-accent focus:bg-panel disabled:opacity-50";

function Label({ id, label, hint, required, children }: { id: string; label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium text-text-2">
        {label}
        {required && <span aria-hidden className="text-danger"> *</span>}
      </label>
      {children}
      {hint && <p className="text-[12px] text-text-3">{hint}</p>}
    </div>
  );
}

export function Input({ label, hint, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const id = useId();
  return (
    <Label id={id} label={label} hint={hint} required={props.required}>
      <input id={id} {...props} className={cn(control, "h-10", className)} />
    </Label>
  );
}

export function Textarea({ label, hint, className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  const id = useId();
  return (
    <Label id={id} label={label} hint={hint} required={props.required}>
      <textarea id={id} {...props} className={cn(control, "min-h-28 resize-y py-2.5 leading-relaxed", className)} />
    </Label>
  );
}

export function Select({
  label,
  hint,
  options,
  placeholder = "Choisir…",
  allowEmpty = false,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string; options: (string | { value: string; label: string })[]; placeholder?: string; allowEmpty?: boolean }) {
  const id = useId();
  return (
    <Label id={id} label={label} hint={hint} required={props.required}>
      {/* key : après un envoi, React remettrait l'ancienne valeur ; la liste repart de la valeur enregistrée */}
      <select key={String(props.defaultValue ?? "")} id={id} {...props} className={cn(control, "h-10 appearance-none bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-8", className)}
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%237d8794' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}
      >
        {/* Liste vide par défaut : rien de pré-sélectionné */}
        <option value="" disabled={!allowEmpty}>
          {placeholder}
        </option>
        {options.map((o) => {
          const { value, label: text } = typeof o === "string" ? { value: o, label: o } : o;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
    </Label>
  );
}

export function SubmitButton({ children, className }: { children: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={cn("btn btn-primary h-10 disabled:opacity-60", className)}>
      {pending ? "Un instant…" : children}
    </button>
  );
}

export function Checkbox({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-[13.5px] text-text-2 select-none">
      <input type="checkbox" {...props} className="size-4 accent-[var(--accent)]" />
      {label}
    </label>
  );
}

/** Message d'erreur ou de réussite renvoyé par une action. */
export function FormMessage({ state }: { state: { error?: string; ok?: string } }) {
  if (state.error)
    return (
      <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-[13px] text-text">
        {state.error}
      </p>
    );
  if (state.ok)
    return (
      <p role="status" className="rounded-md bg-ok-soft px-3 py-2 text-[13px] text-text">
        {state.ok}
      </p>
    );
  return null;
}
