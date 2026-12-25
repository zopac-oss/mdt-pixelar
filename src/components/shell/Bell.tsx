"use client";

import Link from "next/link";
import { useEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell as BellIcon, Trash2, Volume2, VolumeX } from "lucide-react";
import { chime, setSound, soundOn, subscribeSound, unlockAudio } from "./chime";
import { cn } from "@/lib/cn";
import { useArmed } from "../ConfirmAction";
import { readNotice, removeAllNotices, removeNotice } from "./notice-actions";

type Item = { id: string; at: string; text: string; href?: string; read: boolean };

const when = (iso: string) => new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Cloche de la barre du haut : messages pour l'agent (rapport refusé, sanction, suivi rookie…). */
export function Bell({ items }: { items: Item[] }) {
  const [open, setOpen] = useState(false);
  const [confirmAll, setConfirmAll] = useArmed();
  // Une notification supprimée disparaît tout de suite, sans attendre le serveur (« all » : toutes)
  const [shown, hide] = useOptimistic(items, (cur, id: string) => (id === "all" ? [] : cur.filter((i) => i.id !== id)));
  const [, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const unread = shown.filter((i) => !i.read).length;
  const router = useRouter();
  const sound = useSyncExternalStore(subscribeSound, soundOn, () => true);

  // Un son pour CHAQUE nouvelle notification : la cloche demande toutes les 10 s s'il y a du nouveau.
  // « mdt:heard » garde la plus récente déjà annoncée, pour ne pas sonner à chaque page.
  const unreadAts = items.filter((i) => !i.read).map((i) => i.at);
  const seenKey = unreadAts.sort().join(",");
  useEffect(() => {
    unlockAudio();
  }, []);
  useEffect(() => {
    const announce = (ats: string[], fromPoll: boolean) => {
      const heard = localStorage.getItem("mdt:heard") ?? "";
      const fresh = ats.filter((at) => at > heard);
      if (!fresh.length) return;
      localStorage.setItem("mdt:heard", fresh.reduce((m, at) => (at > m ? at : m), heard));
      // Première visite : on retient sans sonner ; ensuite une note par notification (5 au plus d'affilée)
      if (heard) fresh.slice(0, 5).forEach((_, i) => window.setTimeout(() => chime(), i * 650));
      if (fromPoll) router.refresh();
    };
    announce(seenKey ? seenKey.split(",") : [], false);
    const id = window.setInterval(async () => {
      const r = await fetch("/api/notices", { cache: "no-store" }).catch(() => null);
      if (r?.ok) announce(((await r.json()) as { ats?: string[] }).ats ?? [], true);
    }, 10000);
    return () => window.clearInterval(id);
  }, [seenKey, router]);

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
        onClick={() => {
          setConfirmAll(false);
          setOpen((o) => !o);
        }}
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
            <p className="flex items-center gap-1 text-[13.5px] font-semibold">
              Notifications
              <button
                type="button"
                aria-pressed={sound}
                title={sound ? "Son activé : cliquez pour couper" : "Son coupé : cliquez pour l'activer"}
                aria-label={sound ? "Couper le son des notifications" : "Activer le son des notifications"}
                onClick={() => {
                  setSound(!sound);
                  if (!sound) chime(true);
                }}
                className="ml-1 grid size-7 place-items-center rounded-full text-text-3 transition-colors duration-150 hover:bg-hover hover:text-text"
              >
                {sound ? <Volume2 size={15} aria-hidden /> : <VolumeX size={15} aria-hidden />}
              </button>
            </p>
            {unread > 0 && (
              <button type="button" onClick={() => start(() => readNotice())} className="text-[12.5px] text-accent-ink hover:underline">
                Tout marquer comme lu
              </button>
            )}
          </div>
          {shown.length ? (
            <>
            <ul className="max-h-[360px] divide-y divide-line overflow-y-auto">
              {shown.map((n) => {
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
                  <li key={n.id} className="flex items-stretch hover:bg-hover">
                    {n.href ? (
                      <Link href={n.href} onClick={mark} className="flex min-w-0 flex-1 gap-2.5 py-2.5 pl-4">{body}</Link>
                    ) : (
                      <button type="button" onClick={mark} className="flex min-w-0 flex-1 gap-2.5 py-2.5 pl-4 text-left">{body}</button>
                    )}
                    <button
                      type="button"
                      aria-label={`Supprimer la notification : ${n.text}`}
                      title="Supprimer"
                      onClick={() =>
                        start(async () => {
                          hide(n.id);
                          await removeNotice(n.id);
                        })
                      }
                      className="grid min-h-11 w-11 shrink-0 place-items-center text-text-3 transition-colors duration-150 hover:text-danger"
                    >
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={() => {
                if (!confirmAll) return setConfirmAll(true);
                setConfirmAll(false);
                const until = items.reduce((m, i) => (i.at > m ? i.at : m), "");
                start(async () => {
                  hide("all");
                  await removeAllNotices(until);
                });
              }}
              className={cn(
                "flex min-h-11 w-full items-center justify-center gap-2 border-t border-line px-4 text-[13px] transition-colors duration-150 hover:bg-hover",
                confirmAll ? "font-semibold text-danger" : "text-text-2",
              )}
            >
              <Trash2 size={15} aria-hidden />
              {confirmAll ? "Cliquez encore pour tout supprimer" : "Tout supprimer"}
            </button>
            </>
          ) : (
            <p className="px-4 py-6 text-center text-[13px] text-text-3">Aucune notification.</p>
          )}
        </div>
      )}
    </div>
  );
}
