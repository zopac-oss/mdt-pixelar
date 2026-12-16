"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Bell as BellIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { readNotice } from "./notice-actions";

type Item = { id: string; at: string; text: string; href?: string; read: boolean };

const when = (iso: string) => new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Cloche de la barre du haut : messages pour l'agent (rapport refusé, sanction, suivi rookie…). */
export function Bell({ items }: { items: Item[] }) {
  const [open, setOpen] = useState(false);
  const [, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const unread = items.filter((i) => !i.read).length;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label={unread ? `Notifications : ${unread} non lue${unread > 1 ? "s" : ""}` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="relative grid size-9 place-items-center rounded-full text-text-3 transition-colors duration-150 hover:bg-hover hover:text-text"
      >
        <BellIcon aria-hidden className="size-4" />
        {unread > 0 && (
          <span className="tabular absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">{unread > 9 ? "9+" : unread}</span>
        )}
      </button>
      {open && (
        <div className="pop-in absolute top-full right-0 z-40 mt-2 w-[min(360px,calc(100vw-24px))] max-sm:fixed max-sm:inset-x-3 max-sm:top-[calc(var(--topbar-h)+4px)] max-sm:mt-0 max-sm:w-auto overflow-hidden rounded-xl border border-line-strong bg-panel shadow-[0_16px_40px_-12px_rgba(0,0,0,0.7)]">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <p className="text-[13.5px] font-semibold">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={() => start(() => readNotice())} className="text-[12.5px] text-accent-ink hover:underline">
                Tout marquer comme lu
              </button>
            )}
          </div>
          {items.length ? (
            <ul className="max-h-[360px] divide-y divide-line overflow-y-auto">
              {items.map((n) => {
                const body = (
                  <>
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")} />
                    <span className="min-w-0">
                      <span className={cn("block text-[13px]", n.read ? "text-text-2" : "text-text")}>{n.text}</span>
                      <span className="tabular block text-[11.5px] text-text-3">{when(n.at)}</span>
                    </span>
                  </>
                );
                const mark = () => {
                  setOpen(false);
                  if (!n.read) start(() => readNotice(n.id));
                };
                return (
                  <li key={n.id}>
                    {n.href ? (
                      <Link href={n.href} onClick={mark} className="flex gap-2.5 px-4 py-2.5 hover:bg-hover">{body}</Link>
                    ) : (
                      <button type="button" onClick={mark} className="flex w-full gap-2.5 px-4 py-2.5 text-left hover:bg-hover">{body}</button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-[13px] text-text-3">Aucune notification.</p>
          )}
        </div>
      )}
    </div>
  );
}
