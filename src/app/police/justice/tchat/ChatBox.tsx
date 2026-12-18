"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { SendHorizontal, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { chime } from "@/components/shell/chime";
import { postMessage } from "./actions";
import type { ShownMessage } from "./channels";

const time = (iso: string) => new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Fil d'un salon : les nouveaux messages arrivent seuls (toutes les 4 s), avec le son des notifications. */
export function ChatBox({
  channel,
  label,
  initial,
  feed = "/api/doj-chat",
  post = postMessage,
  remove,
}: {
  channel: string;
  label: string;
  initial: ShownMessage[];
  /** Adresse qui renvoie les nouveaux messages (tchat DOJ par défaut). */
  feed?: string;
  post?: (form: FormData) => Promise<{ error?: string }>;
  /** Suppression d'un message, donnée seulement à qui en a le droit. */
  remove?: (id: string) => Promise<{ error?: string }>;
}) {
  const [msgs, setMsgs] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const list = useRef<HTMLOListElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const last = msgs.at(-1)?.at ?? "";

  const pull = async (sound: boolean) => {
    const r = await fetch(`${feed}?canal=${encodeURIComponent(channel)}&apres=${encodeURIComponent(last)}`, { cache: "no-store" }).catch(() => null);
    if (!r?.ok) return;
    const fresh = (await r.json()) as ShownMessage[];
    if (!fresh.length) return;
    setMsgs((old) => [...old, ...fresh.filter((m) => !old.some((o) => o.id === m.id))].slice(-200));
    if (sound && fresh.some((m) => !m.mine)) chime();
  };

  useEffect(() => {
    const id = window.setInterval(() => void pull(true), 4000);
    return () => window.clearInterval(id);
  });

  // Toujours en bas du fil quand un message arrive
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [msgs.length]);

  const send = (form: FormData) =>
    start(async () => {
      const r = await post(form);
      if (r.error) return setError(r.error);
      setError(undefined);
      if (field.current) {
        field.current.value = "";
        field.current.style.height = "";
      }
      await pull(false);
    });

  // Suppression en deux clics : le premier affiche « Confirmer ? » sur le message (confirm() ne s'affiche pas en jeu)
  const [armed, setArmed] = useState<string>();
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(undefined), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  const drop = (id: string) => {
    if (!remove) return;
    if (armed !== id) return setArmed(id);
    setArmed(undefined);
    start(async () => {
      const r = await remove(id);
      if (r.error) return setError(r.error);
      setError(undefined);
      setMsgs((old) => old.filter((m) => m.id !== id));
    });
  };

  return (
    <div className="card flex h-[min(640px,calc(100dvh-230px))] min-h-[380px] flex-col overflow-hidden">
      <ol ref={list} aria-label={`Messages du salon ${label}`} aria-live="polite" className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
        {!msgs.length && <li className="py-10 text-center text-[13px] text-text-3">Aucun message dans ce salon. Écrivez le premier.</li>}
        {msgs.map((m) => (
          <li key={m.id} className={cn("flex", m.mine && "justify-end")}>
            <div className={cn("max-w-[min(560px,85%)] rounded-[12px] px-3.5 py-2", m.mine ? "bg-accent-soft" : "bg-raised")}>
              <p className="flex flex-wrap items-baseline gap-x-2 text-[12px]">
                <span className="font-semibold text-text">{m.mine ? "Vous" : m.name}</span>
                {m.tag && <span className="text-accent-ink">{m.tag}</span>}
                <span className="tabular text-text-3">{time(m.at)}</span>
                {remove && (
                  <button
                    type="button"
                    onClick={() => drop(m.id)}
                    disabled={pending}
                    aria-label={armed === m.id ? "Confirmer la suppression du message" : "Supprimer le message"}
                    title={armed === m.id ? "Supprimer ce message ? Une copie reste dans le journal." : "Supprimer"}
                    className={cn(
                      "ml-auto self-center rounded-md",
                      armed === m.id ? "btn btn-danger h-7 px-2.5 text-[12px] whitespace-nowrap" : "grid size-6 place-items-center text-text-3 hover:bg-danger-soft hover:text-danger",
                    )}
                  >
                    {armed === m.id ? "Confirmer ?" : <Trash2 aria-hidden className="size-3.5" />}
                  </button>
                )}
              </p>
              <p className="mt-0.5 text-[13.5px] break-words whitespace-pre-line">{m.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <form action={send} className="flex items-center gap-2 border-t border-line p-3">
        <input type="hidden" name="channel" value={channel} />
        <label className="sr-only" htmlFor="chat-text">Message</label>
        <textarea
          ref={field}
          id="chat-text"
          name="text"
          rows={1}
          maxLength={1000}
          required
          placeholder={`Écrire dans ${label}… (Entrée pour envoyer, Maj+Entrée pour aller à la ligne)`}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          onInput={(e) => {
            // La zone grandit avec le texte (jusqu'à 8 lignes) au lieu d'une poignée de redimensionnement
            const t = e.currentTarget;
            t.style.height = "auto";
            t.style.height = `${Math.min(t.scrollHeight, 128)}px`;
          }}
          className="block h-10 max-h-32 min-w-0 flex-1 resize-none rounded-[10px] border border-line bg-raised px-3 py-[9px] text-[13.5px] leading-5 outline-none focus:border-accent"
        />
        <button type="submit" disabled={pending} aria-label="Envoyer" className="grid size-10 shrink-0 place-items-center self-end rounded-[10px] bg-accent text-white transition-[transform,background-color] duration-150 hover:bg-accent-hover active:scale-[0.96] disabled:opacity-60">
          <SendHorizontal size={17} aria-hidden className="translate-x-px" />
        </button>
      </form>
      {error && <p role="alert" className="px-4 pb-3 text-[13px] text-danger">{error}</p>}
    </div>
  );
}
