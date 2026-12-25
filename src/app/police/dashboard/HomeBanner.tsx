"use client";

import { useEffect, useState } from "react";

/** Photos du service en fond de l'accueil (un fondu toutes les 8 secondes). */
export function HomeBanner({ images, children }: { images: string[]; children: React.ReactNode }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (images.length < 2) return;
    const id = setInterval(() => setI((n) => (n + 1) % images.length), 8000);
    return () => clearInterval(id);
  }, [images.length]);
  return (
    <div className="relative isolate mb-3 shrink-0 overflow-hidden rounded-[var(--radius-lg)] border border-line">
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
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(9,15,29,0.88)_0%,rgba(9,15,29,0.45)_45%,rgba(9,15,29,0)_100%)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-[rgba(9,15,29,0.8)] to-transparent" />
      <div className="flex min-h-[clamp(150px,20dvh,260px)] flex-wrap content-end items-end justify-between gap-4 px-5 pt-10 pb-5 compact:min-h-[clamp(88px,15dvh,150px)] compact:pt-3 compact:pb-3">{children}</div>
    </div>
  );
}
