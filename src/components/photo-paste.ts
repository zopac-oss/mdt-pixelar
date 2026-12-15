"use client";

/* Ajout de photos commun à tout le MDT : fichier, glisser-déposer ou Ctrl+V, une ou plusieurs images. */
import { useEffect, useRef, type RefObject } from "react";

/** Les images d'une liste de fichiers (sélection, dépôt ou presse-papiers). */
export function imagesOf(files?: FileList | File[] | null): File[] {
  return [...(files ?? [])].filter((f) => f.type.startsWith("image/"));
}

function clipboardImages(e: ClipboardEvent): File[] {
  return [...(e.clipboardData?.items ?? [])]
    .filter((i) => i.kind === "file" && i.type.startsWith("image/"))
    .map((i) => i.getAsFile())
    .filter((f): f is File => !!f);
}

/** Zone survolée par la souris : elle reçoit le Ctrl+V en priorité. Suivie une seule fois pour toute la page. */
let hovered: HTMLElement | null = null;
const ZONE = "[data-photo-zone]";
let tracking = false;
function track() {
  if (tracking) return;
  tracking = true;
  document.addEventListener("pointerover", (e) => {
    hovered = (e.target as HTMLElement | null)?.closest?.<HTMLElement>(ZONE) ?? null;
  });
}

/** Zone qui doit recevoir le collage : celle qui a le focus, sinon celle sous la souris, sinon la zone principale, sinon la seule de la page. */
function owner(target: EventTarget | null): HTMLElement | null {
  const fromFocus = (document.activeElement as HTMLElement | null)?.closest?.<HTMLElement>(ZONE);
  if (fromFocus) return fromFocus;
  const fromTarget = (target as HTMLElement | null)?.closest?.<HTMLElement>(ZONE);
  if (fromTarget) return fromTarget;
  if (hovered?.isConnected) return hovered;
  const all = [...document.querySelectorAll<HTMLElement>(ZONE)];
  return all.find((z) => z.dataset.photoZone === "main") ?? (all.length === 1 ? all[0] : null);
}

/**
 * Branche le Ctrl+V sur une zone photo. La zone porte `data-photo-zone` ("main" pour celle qui
 * reçoit le collage quand rien d'autre n'est visé). Un collage dans un champ de texte hors zone reste du texte.
 */
export function usePhotoPaste(zone: RefObject<HTMLElement | null>, onImages: (files: File[]) => void, enabled = true) {
  const latest = useRef(onImages);
  useEffect(() => {
    latest.current = onImages;
  });

  useEffect(() => {
    if (!enabled) return;
    track();
    const onPaste = (e: ClipboardEvent) => {
      // La zone est lue au moment du collage : elle peut apparaître après le montage.
      const el = zone.current;
      if (!el) return;
      const files = clipboardImages(e);
      if (!files.length) return;
      const t = e.target as HTMLElement | null;
      if (!t?.closest?.(ZONE) && t?.closest?.("input:not([type=file]), textarea, select, [contenteditable]")) return;
      if (owner(e.target) !== el) return;
      e.preventDefault();
      latest.current(files);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [zone, enabled]);
}
