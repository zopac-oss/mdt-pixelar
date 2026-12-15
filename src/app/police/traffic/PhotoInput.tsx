"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { shrinkPhoto } from "../citizens/photo";

/** Photo facultative : clic, glisser-déposer ou Ctrl+V. */
export function PhotoInput({ label = "Photo" }: { label?: string }) {
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState<string>();
  const file = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);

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
      if (target?.closest("input:not([type=file]), textarea, [contenteditable]")) return;
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
      if (!item) return;
      e.preventDefault();
      void take(item.getAsFile());
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  // Le formulaire remis à zéro après l'envoi vide aussi la photo
  useEffect(() => {
    const form = box.current?.closest("form");
    const clear = () => setPhoto("");
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  return (
    <div ref={box}>
      <p className="mb-1.5 text-[13px] font-medium text-text-2">{label}</p>
      <input type="hidden" name="photo" value={photo} />
      <div className="relative">
        <button
          type="button"
          onClick={() => file.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); void take(e.dataTransfer.files[0]); }}
          className="grid h-28 w-full place-items-center overflow-hidden rounded-[var(--radius)] border border-dashed border-line-strong bg-raised transition-colors duration-150 hover:border-accent"
        >
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="Photo jointe" className="size-full object-cover" />
          ) : (
            <span className="flex items-center gap-2 text-[13px] text-text-3">
              <ImagePlus aria-hidden className="size-5" />
              Cliquer ou coller une image (Ctrl+V)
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
  );
}
