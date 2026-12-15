"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { shrinkPhoto } from "@/app/police/citizens/photo";
import { imagesOf, usePhotoPaste } from "./photo-paste";

/**
 * Photos dans un formulaire : un ou plusieurs fichiers, glisser-déposer ou Ctrl+V.
 * Chaque photo part dans un champ caché `name` (lire avec form.getAll côté serveur).
 */
export function PhotoInput({
  label = "Photos",
  name = "photo",
  max = 4,
  side,
  required,
}: {
  label?: string;
  name?: string;
  /** Nombre de photos au plus. */
  max?: number;
  /** Côté le plus long en pixels (par défaut celui des photos d'identité). */
  side?: number;
  required?: boolean;
}) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [over, setOver] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);

  const take = async (files: File[]) => {
    const images = imagesOf(files);
    if (!images.length) return setError("Aucune image dans la sélection.");
    const added: string[] = [];
    let bad = false;
    for (const f of images) {
      try {
        added.push(await shrinkPhoto(f, side, side ? 0.8 : undefined));
      } catch {
        bad = true;
      }
    }
    setPhotos((old) => {
      const all = [...old, ...added];
      setError(all.length > max ? `${max} photo${max > 1 ? "s" : ""} au plus.` : bad ? "Une image est illisible." : undefined);
      return all.slice(0, max);
    });
  };
  usePhotoPaste(box, (f) => void take(f));

  // Le formulaire remis à zéro après l'envoi vide aussi les photos
  useEffect(() => {
    const form = box.current?.closest("form");
    const clear = () => setPhotos([]);
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  const full = photos.length >= max;
  return (
    <div ref={box} data-photo-zone="main">
      <p className="mb-1.5 text-[13px] font-medium text-text-2">
        {label}
        {required && <span className="text-danger"> *</span>}
        {max > 1 && <span className="font-normal text-text-3"> · {max} au plus</span>}
      </p>
      {photos.map((p, i) => (
        <input key={i} type="hidden" name={name} value={p} />
      ))}
      {!!photos.length && (
        <ul className="mb-2 grid grid-cols-4 gap-2">
          {photos.map((p, i) => (
            <li key={i} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-md border border-line object-cover" />
              <button
                type="button"
                aria-label={`Retirer la photo ${i + 1}`}
                onClick={() => setPhotos((old) => old.filter((_, j) => j !== i))}
                className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-bg/85 text-text-2 hover:text-text"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <button
          type="button"
          onClick={() => file.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void take([...e.dataTransfer.files]);
          }}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-[var(--radius)] border border-dashed bg-raised text-[13px] text-text-3 transition-colors duration-150 hover:border-accent hover:text-text",
            photos.length ? "h-10" : "h-24",
            over ? "border-accent bg-accent-soft" : error ? "border-danger" : "border-line-strong",
          )}
        >
          <ImagePlus aria-hidden className="size-5" />
          {photos.length ? "Ajouter d'autres photos" : max > 1 ? "Choisir des fichiers, glisser ou Ctrl+V" : "Choisir un fichier, glisser ou Ctrl+V"}
        </button>
      )}
      <input
        ref={file}
        type="file"
        accept="image/*"
        multiple={max > 1}
        hidden
        onChange={(e) => {
          void take([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {error && <p className="mt-1.5 text-[12px] text-danger">{error}</p>}
    </div>
  );
}
