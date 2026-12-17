"use client";

import { Children, useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { Check, Copy, Printer, Send, ZoomIn, ZoomOut } from "lucide-react";
import { sendToDiscord } from "@/app/police/discord/actions";

import type { DiscordDoc } from "@/lib/webhooks";

/**
 * Aperçu des pages A4 et leurs actions : imprimer (ou enregistrer en PDF)
 * et copier une page en image pour la coller ailleurs.
 */
export function PrintViewer({
  title,
  description,
  pages,
  fileName,
  discord,
  children,
}: {
  discord?: DiscordDoc;
  title: string;
  description: string;
  pages: string[];
  /** Nom du PDF enregistré (le navigateur reprend le titre de la page), ex. « Rapport d'arrestation - Noah Brooks ». */
  fileName: string;
  children: React.ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState<{ label: string; how: string }>();
  const [error, setError] = useState<string>();
  const [sending, startSend] = useTransition();
  const [sent, setSent] = useState<string>();
  /** Zoom de l'aperçu (sans effet sur l'impression). */
  const [zoom, setZoom] = useState<number | null>(null);
  const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5];
  const z = zoom ?? 0.5;
  const step = (d: number) => setZoom(ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, ZOOMS.findIndex((x) => x >= z) + d))]);

  /** Les pages en JPEG (plus légères qu'en PNG), puis l'envoi au serveur qui poste sur Discord. */
  function send() {
    if (!discord) return;
    setSent(undefined);
    if (!discord.ready) {
      setError("Aucun salon Discord n'est relié à ce type de document. Un gradé l'ajoute dans Command Staff › Webhooks Discord.");
      return;
    }
    setError(undefined);
    startSend(async () => {
      const form = new FormData();
      for (const [k, v] of Object.entries(discord)) if (typeof v === "string" && v) form.append(k, v);
      try {
        const { toJpeg } = await import("html-to-image");
        // Les pages de garde restent de côté : Discord montre le document lui-même
        const all = [...(root.current?.querySelectorAll<HTMLElement>("[data-sheet]") ?? [])];
        const sheets = (all.some((p) => !p.classList.contains("cover-sheet")) ? all.filter((p) => !p.classList.contains("cover-sheet")) : all).slice(0, 4);
        for (const [i, page] of sheets.entries()) {
          const url = await toJpeg(page, { pixelRatio: 1.5, quality: 0.85, backgroundColor: "#ffffff", style: { zoom: "1" } });
          form.append("page", await (await fetch(url)).blob(), `page-${i + 1}.jpg`);
        }
      } catch {
        // Sans image, le message part quand même avec son lien
      }
      const r = await sendToDiscord({}, form);
      if (r.error) setError(r.error);
      else setSent(r.ok);
    });
  }

  // Arrivée depuis le bouton « Envoyer sur Discord » d'une fiche : envoi une seule fois,
  // une fois les images chargées, puis l'adresse est nettoyée (recharger ne renvoie pas).
  const autoSend = useEffectEvent(() => send());
  useEffect(() => {
    if (new URL(window.location.href).searchParams.get("discord") !== "1") return;
    const t = setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.delete("discord");
      window.history.replaceState(null, "", url);
      autoSend();
    }, 700);
    return () => clearTimeout(t);
  }, []);

  // Ctrl+P comme le bouton : le PDF prend le nom du document, puis la page retrouve son titre.
  useEffect(() => {
    let before = document.title;
    const start = () => {
      before = document.title;
      document.title = fileName;
    };
    const end = () => {
      document.title = before;
    };
    window.addEventListener("beforeprint", start);
    window.addEventListener("afterprint", end);
    return () => {
      window.removeEventListener("beforeprint", start);
      window.removeEventListener("afterprint", end);
    };
  }, [fileName]);

  async function copy(i: number) {
    const label = pages[i];
    const page = root.current?.querySelectorAll<HTMLElement>("[data-sheet]")[i];
    if (!page) return;
    setError(undefined);
    let blob: Blob | null = null;
    try {
      const { toBlob } = await import("html-to-image");
      blob = await toBlob(page, { pixelRatio: 2, backgroundColor: "#ffffff", style: { zoom: "1" } });
    } catch {
      blob = null;
    }
    if (!blob) {
      setError("Impossible de créer l'image. Utilisez « Imprimer ou PDF ».");
      return;
    }
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setDone({ label, how: "Copiée" });
    } catch {
      // Presse-papiers refusé par le navigateur : on télécharge l'image à la place.
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${fileName}${pages.length > 1 ? ` - ${label}` : ""}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      setDone({ label, how: "Image téléchargée" });
    }
    setTimeout(() => setDone(undefined), 2200);
  }

  return (
    <div className="print-root">
      <div className="no-print mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{title}</h1>
          <p className="mt-1 text-[13.5px] text-text-2">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {discord && (
            <button type="button" onClick={send} disabled={sending} className="btn btn-ghost h-10 disabled:opacity-60">
              {sent ? <Check aria-hidden className="size-4 text-ok" /> : <Send aria-hidden className="size-4" />}
              {sending ? "Envoi…" : sent ? "Envoyé" : "Envoyer sur Discord"}
            </button>
          )}
          <button type="button" onClick={() => window.print()} className="btn btn-primary h-10">
            <Printer aria-hidden className="size-4" />
            Imprimer ou enregistrer en PDF
          </button>
        </div>
      </div>
      {sent && <p role="status" className="no-print mb-3 text-[13px] text-ok">{sent}</p>}
      {error && <p className="no-print mb-3 text-[13px] text-danger">{error}</p>}
      <div className="no-print mb-2 flex items-center justify-end gap-1" role="group" aria-label="Zoom de l'aperçu">
        <button type="button" onClick={() => step(-1)} disabled={z <= ZOOMS[0]} aria-label="Dézoomer" className="grid size-8 place-items-center rounded-full border border-line-strong text-text-2 transition-colors duration-150 hover:bg-hover hover:text-text disabled:opacity-40"><ZoomOut aria-hidden className="size-4" /></button>
        <button type="button" onClick={() => setZoom(null)} className="tabular h-8 min-w-14 rounded-md px-2 text-[12.5px] text-text-2 hover:bg-hover hover:text-text" title="Taille par défaut">{Math.round(z * 200)} %</button>
        <button type="button" onClick={() => step(1)} disabled={z >= ZOOMS[ZOOMS.length - 1]} aria-label="Zoomer" className="grid size-8 place-items-center rounded-full border border-line-strong text-text-2 transition-colors duration-150 hover:bg-hover hover:text-text disabled:opacity-40"><ZoomIn aria-hidden className="size-4" /></button>
      </div>
      <div ref={root} className="print-pages card flex flex-wrap justify-center gap-6 overflow-x-auto p-6">
        {Children.toArray(children).map((node, i) => (
          <figure key={i} className="flex shrink-0 flex-col items-center gap-3">
            <div className="sheet-frame overflow-hidden rounded-[4px] shadow-[0_18px_40px_-16px_rgba(0,0,0,0.8)]" style={zoom ? { zoom } : undefined}>{node}</div>
            <button type="button" onClick={() => copy(i)} className="no-print btn btn-ghost h-8 text-[12.5px]">
              {done?.label === pages[i] ? <Check aria-hidden className="size-3.5 text-ok" /> : <Copy aria-hidden className="size-3.5" />}
              {done?.label === pages[i] ? done.how : `Copier ${pages[i] ?? "la page"}`}
            </button>
          </figure>
        ))}
      </div>
    </div>
  );
}

