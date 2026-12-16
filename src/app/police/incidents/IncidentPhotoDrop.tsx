"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { shrinkPhoto } from "@/app/police/citizens/photo";
import { imagesOf, usePhotoPaste } from "@/components/photo-paste";
import { addIncidentPhotos } from "./actions";

/** Zone photo de l'incident : clic, glisser-déposer ou Ctrl+V, l'envoi est immédiat. */
export function IncidentPhotoDrop({ incident, empty }: { incident: string; empty: boolean }) {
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
    <div className="p-5">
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
          "grid cursor-pointer place-items-center rounded-[var(--radius)] border border-dashed border-line-strong px-4 text-center transition-colors hover:bg-hover",
          empty ? "py-10" : "py-5",
          over && "border-accent bg-accent-soft",
        )}
      >
        <div>
          <p className="text-[13.5px] text-text-2">{pending ? "Envoi…" : empty ? "Aucune photo" : "Ajouter des photos"}</p>
          <p className="mt-1 text-[12px] text-text-3">Choisir des fichiers, glisser ou Ctrl+V</p>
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
      {error && <p className="mt-2 text-[12.5px] text-danger">{error}</p>}
    </div>
  );
}
