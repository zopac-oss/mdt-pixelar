"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { setCitizenPhoto } from "../actions";

const MAX = 360; // côté le plus long, en pixels

/** Réduit l'image collée et la convertit en JPEG léger. */
async function shrink(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

/** Photo du citoyen : Ctrl+V n'importe où sur la fiche pour la poser ou la remplacer. */
export function PhotoPaste({ id, name, photo }: { id: string; name: string; photo?: string }) {
  const [preview, setPreview] = useState(photo);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);

  const save = (next: string | null) =>
    start(async () => {
      const res = await setCitizenPhoto(id, next);
      if (res.error) setError(res.error);
      else {
        setError(undefined);
        setPreview(next ?? undefined);
      }
    });

  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      // Ne pas voler un collage destiné à un champ de texte
      if (target && target !== box.current && target.closest("input, textarea, [contenteditable]")) return;
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
      const file = item?.getAsFile();
      if (!file) return;
      e.preventDefault();
      try {
        save(await shrink(file));
      } catch {
        setError("Image illisible.");
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // save ne change pas d'une saisie à l'autre
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <div className="group relative shrink-0">
      <div
        ref={box}
        tabIndex={0}
        aria-label={preview ? `Photo de ${name}. Ctrl+V pour la remplacer.` : `Aucune photo. Ctrl+V pour coller une photo de ${name}.`}
        title="Ctrl+V pour coller une photo"
        className={cn(
          "grid size-24 place-items-center overflow-hidden rounded-md border bg-raised outline-none focus-visible:border-accent",
          preview ? "border-line-strong" : "border-dashed border-line-strong",
          pending && "opacity-60",
        )}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={`Photo de ${name}`} className="size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1 px-2 text-center text-[11px] leading-tight text-text-3">
            <ImagePlus aria-hidden className="size-5" />
            Ctrl+V
          </span>
        )}
      </div>
      {preview && (
        <button
          type="button"
          onClick={() => save(null)}
          aria-label="Retirer la photo"
          className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full border border-line-strong bg-panel text-text-3 opacity-0 transition-opacity duration-150 group-hover:opacity-100 hover:text-danger focus-visible:opacity-100"
        >
          <X aria-hidden className="size-3.5" />
        </button>
      )}
      {error && <p className="absolute top-full left-0 mt-1 w-40 text-[11.5px] text-danger">{error}</p>}
    </div>
  );
}
