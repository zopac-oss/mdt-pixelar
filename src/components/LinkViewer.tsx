"use client";

import { useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { embedUrl } from "@/app/police/academy/ressources/builtin";

const isImage = (url: string) => /^data:image\//i.test(url) || /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(url);

/**
 * Bouton qui affiche un lien dans le MDT, dans une grande fenêtre : image, aperçu Google Docs ou lecteur YouTube,
 * sinon la page elle-même. Rien ne s'ouvre dans un nouvel onglet (la tablette en jeu n'en a pas).
 */
export function LinkViewer({ url, title, className, children }: { url: string; title: string; className?: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const src = embedUrl(url);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          requestAnimationFrame(() => dialog.current?.showModal());
        }}
        className={className}
      >
        {children}
      </button>
      <dialog
        ref={dialog}
        aria-label={title}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="m-auto h-[calc(100dvh-32px)] w-[min(1100px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line-strong bg-panel p-0 text-text backdrop:bg-black/75"
      >
        {open && (
          <div className="flex h-full flex-col">
            <header className="flex items-center gap-3 border-b border-line px-4 py-2.5">
              <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{title}</span>
              <button type="button" onClick={() => dialog.current?.close()} className="btn btn-ghost h-10">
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
              <iframe
                src={src}
                title={title}
                className="min-h-0 w-full flex-1 bg-white"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
