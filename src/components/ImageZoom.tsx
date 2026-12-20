"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

type Shown = { src: string; alt: string; caption?: string };

/**
 * Photo en grand, dans la page (pas de fenêtre par-dessus : la tablette en jeu affiche tout dans le MDT).
 * Placée au-dessus des vignettes, elle se ferme avec « Fermer ».
 */
export function PhotoPanel({ src, alt, caption, meta, actions, onClose }: Shown & { meta?: string; actions?: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [src]);
  return (
    <figure ref={ref} className="overflow-hidden rounded-xl border border-line-strong bg-panel">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="max-h-[min(60dvh,560px)] w-full bg-black object-contain" />
      <figcaption className="flex flex-wrap items-center gap-3 px-4 py-3">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-medium">{caption ?? alt}</span>
          {meta && <span className="block text-[12px] text-text-3">{meta}</span>}
        </span>
        {actions}
        <button type="button" onClick={onClose} className="btn btn-ghost h-10">
          <X aria-hidden className="size-4" />
          Fermer
        </button>
      </figcaption>
    </figure>
  );
}

const Zoom = createContext<((s: Shown) => void) | null>(null);

/** Zone de photos : la photo cliquée s'affiche en grand en haut de la zone, dans la page. */
export function ZoomArea({ children, className }: { children: ReactNode; className?: string }) {
  const [shown, setShown] = useState<Shown | null>(null);
  return (
    <Zoom.Provider value={setShown}>
      <div className={className}>
        {shown && (
          <div className="mb-3">
            <PhotoPanel {...shown} onClose={() => setShown(null)} />
          </div>
        )}
        {children}
      </div>
    </Zoom.Provider>
  );
}

/** Vignette : un clic l'affiche en grand dans sa zone de photos (ZoomArea). */
export function ImageZoom({ src, alt, caption, className, buttonClass }: { src: string; alt: string; caption?: string; className?: string; buttonClass?: string }) {
  const show = useContext(Zoom);
  return (
    <button type="button" onClick={() => show?.({ src, alt, caption })} className={`group block w-full overflow-hidden ${buttonClass ?? ""}`} aria-label={`Agrandir : ${alt}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className={`transition-transform duration-200 group-hover:scale-[1.03] ${className ?? ""}`} />
    </button>
  );
}
