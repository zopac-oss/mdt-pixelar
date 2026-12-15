"use client";

import { Children, useEffect, useRef, useState } from "react";
import { Check, Copy, Printer } from "lucide-react";

/**
 * Aperçu des pages A4 et leurs actions : imprimer (ou enregistrer en PDF)
 * et copier une page en image pour la coller ailleurs.
 */
export function PrintViewer({
  title,
  description,
  pages,
  fileName,
  children,
}: {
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
        <button type="button" onClick={() => window.print()} className="btn btn-primary h-10">
          <Printer aria-hidden className="size-4" />
          Imprimer ou enregistrer en PDF
        </button>
      </div>
      {error && <p className="no-print mb-3 text-[13px] text-danger">{error}</p>}
      <div ref={root} className="print-pages card flex flex-wrap justify-center gap-6 p-6">
        {Children.toArray(children).map((node, i) => (
          <figure key={i} className="flex shrink-0 flex-col items-center gap-3">
            <div className="sheet-frame overflow-hidden rounded-[4px] shadow-[0_18px_40px_-16px_rgba(0,0,0,0.8)]">{node}</div>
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

