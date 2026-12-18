"use client";

import { useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { embedUrl } from "@/app/police/academy/ressources/builtin";

const isImage = (url: string) => /^data:image\//i.test(url) || /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(url);

/**
 * Bouton qui affiche un lien dans la page, sous le bouton : image, aperçu Google Docs, lecteur YouTube,
 * sinon la page elle-même. Ni nouvel onglet ni fenêtre pop-up (la tablette en jeu n'en a pas).
 * Dans une rangée flex-wrap, l'aperçu passe à la ligne sur toute la largeur.
 */
export function LinkViewer({ url, title, className, children }: { url: string; title: string; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={className}>
        {children}
      </button>
      {open && (
        <section aria-label={title} className="flex h-[min(560px,70dvh)] w-full basis-full flex-col overflow-hidden rounded-xl border border-line-strong bg-panel">
          <header className="flex items-center gap-3 border-b border-line px-4 py-2">
            <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">{title}</span>
            <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost h-10">
              <X aria-hidden className="size-4" />
              Fermer
            </button>
          </header>
          {isImage(url) ? (
            <div className="grid min-h-0 flex-1 place-items-center bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={title} className="max-h-full max-w-full object-contain" />
            </div>
          ) : (
            <iframe src={embedUrl(url)} title={title} className="min-h-0 w-full flex-1 bg-white" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          )}
        </section>
      )}
    </>
  );
}
