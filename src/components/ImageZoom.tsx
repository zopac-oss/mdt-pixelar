"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";

/** Vignette : un clic ouvre la photo en grand dans le MDT (pas de nouvel onglet). */
export function ImageZoom({ src, alt, caption, className }: { src: string; alt: string; caption?: string; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          requestAnimationFrame(() => dialog.current?.showModal());
        }}
        className="group block w-full overflow-hidden"
        aria-label={`Agrandir : ${alt}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className={`transition-transform duration-200 group-hover:scale-[1.03] ${className ?? ""}`} />
      </button>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="m-auto max-h-[calc(100dvh-32px)] w-[min(1000px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line-strong bg-panel p-0 text-text backdrop:bg-black/75"
      >
        {open && (
          <figure className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} className="max-h-[calc(100dvh-100px)] w-full bg-black object-contain" />
            <figcaption className="flex items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1 truncate text-[13.5px]">{caption ?? alt}</span>
              <button type="button" onClick={() => dialog.current?.close()} className="btn btn-ghost h-9">
                <X aria-hidden className="size-4" />
                Fermer
              </button>
            </figcaption>
          </figure>
        )}
      </dialog>
    </>
  );
}
