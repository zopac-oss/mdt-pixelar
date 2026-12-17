"use client";

import { useEffect, useState } from "react";

/** Photos du service en fond, sous l'en-tête de l'accueil : un fondu toutes les 8 secondes. */
export function HomeBanner({ images, children }: { images: string[]; children: React.ReactNode }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (images.length < 2) return;
    const id = setInterval(() => setI((n) => (n + 1) % images.length), 8000);
    return () => clearInterval(id);
  }, [images.length]);
  return (
    <div className="relative isolate mb-6 shrink-0 overflow-hidden rounded-[16px] border border-line fit:mb-3">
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
      {/* Voile sombre : le texte reste lisible quelle que soit la photo */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(7,13,26,0.94)_0%,rgba(7,13,26,0.72)_45%,rgba(7,13,26,0.25)_100%)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-16 bg-gradient-to-t from-[rgba(7,13,26,0.7)] to-transparent" />
      <div className="flex min-h-[170px] flex-col justify-end px-6 pt-10 pb-1 sm:min-h-[200px] fit:min-h-[clamp(92px,18dvh,200px)] fit:pt-4 [&>div]:mb-5 fit:[&>div]:mb-3">{children}</div>
    </div>
  );
}
