"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Lightbulb } from "lucide-react";
import { helpFor } from "@/lib/help";

/** Lampe jaune de la barre du haut : survol, clic ou clavier pour l'aide de la page ouverte. */
export function HelpLamp() {
  const help = helpFor(usePathname());
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) {
        setOpen(false);
        setPinned(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  if (!help) return null;
  const show = () => {
    clearTimeout(timer.current);
    setOpen(true);
  };
  const hide = () => {
    if (pinned) return;
    timer.current = setTimeout(() => setOpen(false), 150);
  };

  return (
    <div ref={box} className="relative" onMouseEnter={show} onMouseLeave={hide}>
      <button
        type="button"
        aria-label={`Aide : ${help.title}`}
        aria-expanded={open}
        onClick={() => {
          setPinned((p) => !p || !open);
          setOpen((o) => !(o && pinned));
        }}
        onFocus={show}
        onBlur={hide}
        className="grid size-9 place-items-center rounded-full text-warn transition-colors duration-150 hover:bg-warn/10"
      >
        <Lightbulb aria-hidden className="size-4" />
      </button>
      {open && (
        <div role="tooltip" className="pop-in absolute top-full right-0 z-40 mt-2 w-[min(340px,calc(100vw-24px))] max-sm:fixed max-sm:inset-x-3 max-sm:top-[calc(var(--topbar-h)+4px)] max-sm:mt-0 max-sm:w-auto rounded-xl border border-warn/30 bg-panel p-4 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.7)]">
          <p className="flex items-center gap-2 text-[13.5px] font-semibold">
            <Lightbulb aria-hidden className="size-4 text-warn" />
            {help.title}
          </p>
          <ul className="mt-2.5 space-y-2">
            {help.tips.map((t) => (
              <li key={t} className="flex gap-2 text-[13px] leading-relaxed text-text-2">
                <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-warn" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
