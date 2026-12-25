"use client";

import { useEffect, useState } from "react";

/** Photos du service en fond de l'accueil (un fondu toutes les 8 secondes), avec les chiffres du service au pied. */
export function HomeBanner({ images, footer, children }: { images: string[]; footer: React.ReactNode; children: React.ReactNode }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (images.length < 2) return;
    const id = setInterval(() => setI((n) => (n + 1) % images.length), 8000);
    return () => clearInterval(id);
  }, [images.length]);
  return (
    <div className="dash-banner relative isolate mb-4 flex shrink-0 flex-col overflow-hidden rounded-[var(--radius-lg)] border border-line fit:mb-3">
      {images.map((src, n) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt=""
          aria-hidden
          className="absolute inset-0 -z-20 size-full object-cover transition-opacity duration-[1200ms] ease-out"
          style={{ opacity: n === i ? 1 : 0 }}
        />
      ))}
      {/* Voile sombre à gauche et en bas : le texte reste lisible quelle que soit la photo, le reste de l'image se voit */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(7,13,26,0.86)_0%,rgba(7,13,26,0.5)_45%,rgba(7,13,26,0.1)_100%)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-[rgba(7,13,26,0.8)] to-transparent" />
      <div className="flex min-h-[170px] flex-1 flex-wrap items-end justify-between gap-4 px-6 pt-10 pb-5 fit:min-h-[clamp(88px,15dvh,200px)] fit:px-5 fit:pt-4 fit:pb-4">{children}</div>
      <div className="border-t border-line bg-[rgba(7,13,26,0.78)]">{footer}</div>
    </div>
  );
}
