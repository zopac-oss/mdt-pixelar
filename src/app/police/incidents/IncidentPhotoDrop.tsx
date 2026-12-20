"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { shrinkPhoto } from "@/app/police/citizens/photo";
import { imagesOf, usePhotoPaste } from "@/components/photo-paste";
import { addIncidentPhotos } from "./actions";

/** Zone photo de l'incident : clic, glisser-déposer ou Ctrl+V, l'envoi est immédiat. Catégorie facultative, choisie avant. */
export function IncidentPhotoDrop({ incident, empty, categories }: { incident: string; empty: boolean; categories: string[] }) {
  const [category, setCategory] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const router = useRouter();

  const take = async (files: File[]) => {
    const images = imagesOf(files).slice(0, 10);
    if (!images.length) return setError("Aucune image dans la sélection.");
    const fd = new FormData();
    fd.set("incident", incident);
    fd.set("category", category);
    for (const f of images) {
      try {
        fd.append("photos", await shrinkPhoto(f, 1280, 0.8));
      } catch {
        return setError("Une image est illisible.");
      }
    }
    start(async () => {
      const res = await addIncidentPhotos({}, fd);
      setError(res.error);
      router.refresh();
    });
  };
  usePhotoPaste(box, (f) => void take(f));

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        aria-label="Catégorie des prochaines photos"
        className="h-10 shrink-0 rounded-[var(--radius-sm)] border border-line bg-raised px-3 text-[13px] outline-none focus:border-accent sm:w-48 sm:self-center"
      >
        <option value="">Sans catégorie</option>
        {categories.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      <div
        ref={box}
        role="button"
        tabIndex={0}
        aria-label="Ajouter des photos"
        data-photo-zone
        onClick={() => file.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), file.current?.click())}
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void take([...e.dataTransfer.files]);
        }}
        className={cn(
          "grid min-w-0 flex-1 cursor-pointer place-items-center rounded-[var(--radius)] border border-dashed border-line-strong px-4 text-center transition-colors hover:bg-hover",
          empty ? "py-6" : "py-3",
          over && "border-accent bg-accent-soft",
        )}
      >
        <div>
          <p className="text-[13px] text-text-2">{pending ? "Envoi…" : empty ? "Aucune photo" : "Ajouter des photos"}</p>
          <p className="mt-0.5 text-[11.5px] text-text-3">Choisir des fichiers, glisser ou Ctrl+V</p>
        </div>
        <input
          ref={file}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            void take([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>
      {error && <p className="text-[12.5px] text-danger sm:self-center">{error}</p>}
    </div>
  );
}
