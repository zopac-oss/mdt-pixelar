import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

/** Frise d'étapes : les étapes passées sont cochées, l'étape en cours entourée. */
export function Steps({ steps, current, label }: { steps: readonly string[]; current: number; label: string }) {
  return (
    <ol aria-label={label} className="flex items-start">
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        const done = i < current || (last && i === current);
        const now = i === current && !done;
        return (
          <li key={s} className="flex flex-1 flex-col last:flex-none" aria-current={now ? "step" : undefined}>
            <div className="flex w-full items-center">
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border text-[12px] font-semibold",
                  done && "border-accent bg-accent text-on-accent",
                  now && "border-accent bg-accent-soft text-accent-ink ring-4 ring-accent-soft",
                  !done && !now && "border-line-strong text-text-3",
                )}
              >
                {done ? <Check aria-hidden className="size-3.5" /> : i + 1}
              </span>
              {!last && <span className={cn("h-px flex-1", i < current ? "bg-accent" : "bg-line-strong")} />}
            </div>
            <span className={cn("mt-2 text-[12.5px] whitespace-nowrap", now ? "font-medium text-text" : done ? "text-text-2" : "text-text-3")}>
              {s}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
