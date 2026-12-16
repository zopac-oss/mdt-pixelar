import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const TONES = {
  accent: "text-accent bg-accent-soft",
  danger: "text-danger bg-danger-soft",
  warn: "text-warn bg-warn-soft",
  ok: "text-ok bg-ok-soft",
};

/** Titre des pages Metro : icône, titre, compteur, actions à droite. */
export function MetroTitle({ icon: Icon, title, count, tone = "accent", description, actions }: { icon: LucideIcon; title: string; count?: number; tone?: keyof typeof TONES; description?: string; actions?: React.ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-center gap-3">
      <span className={cn("grid size-9 place-items-center rounded-lg", TONES[tone])}>
        <Icon aria-hidden className="size-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <h1 className="flex items-center gap-2 text-[22px] font-semibold tracking-tight">
          {title}
          {count !== undefined && <span className={cn("tabular rounded-md px-1.5 py-0.5 text-[12.5px] font-medium", TONES[tone])}>{count}</span>}
        </h1>
        {description && <p className="mt-0.5 text-[13px] text-text-2">{description}</p>}
      </div>
      {actions}
    </header>
  );
}
