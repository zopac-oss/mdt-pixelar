"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { setCitizenPhoto } from "../actions";
import { shrinkPhoto as shrink } from "../photo";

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

  const initials = name.split(" ").map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase();
  return (
    <div className="group relative">
      <div
        ref={box}
        tabIndex={0}
        aria-label={preview ? `Photo de ${name}. Ctrl+V pour la remplacer.` : `Aucune photo. Ctrl+V pour coller une photo de ${name}.`}
        title="Ctrl+V pour coller une photo"
        className={cn(
          "card relative grid aspect-[4/5] w-full place-items-center overflow-hidden outline-none focus-visible:border-accent",
          pending && "opacity-60",
        )}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={`Photo de ${name}`} className="absolute inset-0 size-full object-cover" />
        ) : (
          <span aria-hidden className="text-[64px] font-semibold tracking-tight text-text-3/70">{initials}</span>
        )}
        <span className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
          <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-panel/85 px-3 text-[12.5px] text-text-2 backdrop-blur hover:text-text">
            <ImagePlus aria-hidden className="size-3.5" />
            {preview ? "Changer" : "Ajouter une photo"}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  save(await shrink(f));
                } catch {
                  setError("Image illisible.");
                }
              }}
            />
          </label>
          {preview && (
            <button type="button" onClick={() => save(null)} aria-label="Retirer la photo" className="grid size-8 place-items-center rounded-full border border-line-strong bg-panel/85 text-text-3 backdrop-blur hover:text-danger">
              <X aria-hidden className="size-3.5" />
            </button>
          )}
        </span>
      </div>
      {error && <p className="mt-1.5 text-[12px] text-danger">{error}</p>}
    </div>
  );
}
