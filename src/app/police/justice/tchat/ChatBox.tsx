"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { SendHorizontal } from "lucide-react";
import { cn } from "@/lib/cn";
import { chime } from "@/components/shell/chime";
import { postMessage } from "./actions";
import type { ShownMessage } from "./channels";

const time = (iso: string) => new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Fil d'un salon : les nouveaux messages arrivent seuls (toutes les 4 s), avec le son des notifications. */
export function ChatBox({ channel, label, initial }: { channel: string; label: string; initial: ShownMessage[] }) {
  const [msgs, setMsgs] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const list = useRef<HTMLOListElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const last = msgs.at(-1)?.at ?? "";

  const pull = async (sound: boolean) => {
    const r = await fetch(`/api/doj-chat?canal=${channel}&apres=${encodeURIComponent(last)}`, { cache: "no-store" }).catch(() => null);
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
      const r = await postMessage(form);
      if (r.error) return setError(r.error);
      setError(undefined);
      if (field.current) field.current.value = "";
      await pull(false);
    });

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
              </p>
              <p className="mt-0.5 text-[13.5px] break-words whitespace-pre-line">{m.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <form action={send} className="flex items-end gap-2 border-t border-line p-3">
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
          className="max-h-32 min-h-10 flex-1 resize-y rounded-md border border-line bg-raised px-3 py-2 text-[13.5px] outline-none focus:border-accent"
        />
        <button type="submit" disabled={pending} aria-label="Envoyer" className="btn btn-primary h-10 w-10 shrink-0 !px-0 disabled:opacity-60">
          <SendHorizontal size={17} aria-hidden />
        </button>
      </form>
      {error && <p role="alert" className="px-4 pb-3 text-[13px] text-danger">{error}</p>}
    </div>
  );
}
