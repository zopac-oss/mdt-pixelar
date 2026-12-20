"use client";

import { useRef } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

/** Liste déroulante enregistrée dès qu'on change de choix (leads, plan opérationnel). */
export function AutoSelect({
  action,
  incident,
  name,
  value,
  options,
  empty,
  label,
  className,
}: {
  action: (form: FormData) => Promise<void>;
  incident: string;
  name: string;
  value: string;
  options: { id: string; label: string }[];
  empty: string;
  label: string;
  className?: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="relative -mx-2.5">
      <input type="hidden" name="incident" value={incident} />
      <select
        key={value}
        name={name}
        defaultValue={value}
        aria-label={label}
        onChange={() => form.current?.requestSubmit()}
        className={cn("h-10 w-full cursor-pointer appearance-none truncate rounded-[var(--radius-sm)] border border-transparent bg-transparent pr-9 pl-2.5 outline-none hover:border-line-strong hover:bg-black/15 focus:border-accent", className)}
      >
        <option value="">{empty}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>{o.label}</option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-text-3" />
    </form>
  );
}
