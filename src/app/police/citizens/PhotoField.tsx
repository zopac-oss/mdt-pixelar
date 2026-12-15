"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { shrinkPhoto } from "./photo";

/** Photo d'identité dans le formulaire : Ctrl+V n'importe où, clic ou glisser-déposer. */
export function PhotoField({ initial, required }: { initial?: string; required: boolean }) {
  const [photo, setPhoto] = useState(initial ?? "");
  const [error, setError] = useState<string>();
  const [over, setOver] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const take = async (blob?: Blob | null) => {
    if (!blob || !blob.type.startsWith("image/")) return setError("Ce n'est pas une image.");
    try {
      setPhoto(await shrinkPhoto(blob));
      setError(undefined);
    } catch {
      setError("Image illisible.");
    }
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      // Un collage dans un champ de texte reste du texte
      if (target?.closest("input:not([type=file]), textarea, [contenteditable]")) return;
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
      if (!item) return;
      e.preventDefault();
      void take(item.getAsFile());
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-text-2">
          Photo d&apos;identité{required && <span className="text-danger"> *</span>}
        </p>
        <input type="hidden" name="photo" value={photo} />
        <div className="relative">
          <button
            type="button"
            onClick={() => file.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}
            className={cn(
              "grid aspect-[3/4] w-full place-items-center overflow-hidden rounded-[var(--radius)] border border-dashed bg-raised transition-colors duration-150 hover:border-accent",
              over ? "border-accent bg-accent-soft" : error ? "border-danger" : "border-line-strong",
              photo && "border-solid",
            )}
          >
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="Photo d'identité" className="size-full object-cover" />
            ) : (
              <span className="flex flex-col items-center gap-2 px-4 text-center text-[13px] text-text-3">
                <ImagePlus aria-hidden className="size-6" />
                Cliquer ou coller une image
                <kbd className="rounded border border-line-strong px-1.5 py-0.5 font-mono text-[11px]">Ctrl+V</kbd>
              </span>
            )}
          </button>
          {photo && (
            <button type="button" aria-label="Retirer la photo" onClick={() => setPhoto("")} className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-bg/80 text-text-2 hover:text-text">
              <X aria-hidden className="size-4" />
            </button>
          )}
        </div>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
        {error && <p className="mt-1.5 text-[12px] text-danger">{error}</p>}
      </div>
      <div className="rounded-[var(--radius)] border border-line p-3 text-[12.5px] text-text-2">
        <p className="mb-2 font-medium text-text">Guide photo</p>
        <ul className="space-y-1.5">
          <li className="flex gap-2"><Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-ok" />De face, tête et épaules</li>
          <li className="flex gap-2"><Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-ok" />Visage net, fond neutre</li>
          <li className="flex gap-2"><X aria-hidden className="mt-0.5 size-3.5 shrink-0 text-danger" />Pas en pied, ni de loin</li>
          <li className="flex gap-2"><X aria-hidden className="mt-0.5 size-3.5 shrink-0 text-danger" />Pas de masque ni de lunettes noires</li>
        </ul>
      </div>
    </div>
  );
}
