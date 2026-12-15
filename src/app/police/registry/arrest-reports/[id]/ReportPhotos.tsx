"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Trash2, X } from "lucide-react";
import { shrinkPhoto } from "@/app/police/citizens/photo";
import { addReportPhoto, deleteReportPhoto } from "../photo-actions";
import { cn } from "@/lib/cn";

export type PhotoView = { id: string; src: string; caption?: string; meta: string; canDelete: boolean };

/** Côté le plus long d'une photo de preuve, en pixels. */
const MAX = 1280;

/**
 * Ajout d'une photo : bouton, glisser-déposer ou Ctrl+V sur la zone.
 * La photo est réduite dans le navigateur, puis on peut ajouter une légende.
 */
export function PhotoAdd({ reportId, target, label = "Ajouter une photo", compact = false }: { reportId: string; target: string; label?: string; compact?: boolean }) {
  const [preview, setPreview] = useState<string>();
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string>();
  const [over, setOver] = useState(false);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  async function take(file?: File | null) {
    setError(undefined);
    if (!file || !file.type.startsWith("image/")) return setError("Ce fichier n'est pas une image.");
    try {
      setPreview(await shrinkPhoto(file, MAX, 0.8));
    } catch {
      setError("Image illisible.");
    }
  }

  function save() {
    if (!preview) return;
    const fd = new FormData();
    fd.set("id", reportId);
    fd.set("target", target);
    fd.set("src", preview);
    fd.set("caption", caption);
    start(async () => {
      const res = await addReportPhoto(fd);
      if (res.error) return setError(res.error);
      setPreview(undefined);
      setCaption("");
    });
  }

  if (preview)
    return (
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-line-strong bg-raised/50 p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={preview} alt="Aperçu" className="h-20 w-28 shrink-0 rounded-lg object-cover" />
        <label className="min-w-[180px] flex-1 space-y-1">
          <span className="block text-[12.5px] text-text-2">Légende (facultatif)</span>
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={140}
            placeholder="Ex. coffre du véhicule, vue de face"
            className="h-9 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent"
          />
        </label>
        <div className="flex gap-2">
          <button type="button" onClick={save} disabled={pending} className="btn btn-primary h-9 disabled:opacity-60">
            {pending ? "Envoi…" : "Enregistrer"}
          </button>
          <button type="button" onClick={() => setPreview(undefined)} className="btn btn-ghost h-9">
            Annuler
          </button>
        </div>
        {error && <p className="w-full text-[12.5px] text-danger">{error}</p>}
      </div>
    );

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label={`${label}. Entrée pour choisir un fichier, Ctrl+V pour coller une image.`}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), input.current?.click())}
        onPaste={(e) => {
          const f = [...e.clipboardData.files].find((x) => x.type.startsWith("image/"));
          if (f) {
            e.preventDefault();
            take(f);
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed text-text-2 transition-colors duration-150 outline-none hover:border-line-strong hover:text-text focus-visible:border-accent",
          compact ? "h-9 px-3 text-[12.5px]" : "h-24 flex-col text-[13px]",
          over ? "border-accent bg-accent-soft" : "border-line",
        )}
      >
        <ImagePlus aria-hidden className={compact ? "size-4" : "size-5"} />
        <span>
          {label}
          {!compact && <span className="block text-center text-[12px] text-text-3">Cliquer, glisser l&apos;image ou Ctrl+V</span>}
        </span>
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => take(e.target.files?.[0])} />
      {error && <p className="mt-1.5 text-[12.5px] text-danger">{error}</p>}
    </div>
  );
}

/** Vignettes ; un clic ouvre la photo en grand. */
export function PhotoGrid({ photos, size = "md" }: { photos: PhotoView[]; size?: "sm" | "md" }) {
  const [open, setOpen] = useState<PhotoView | null>(null);
  const [pending, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);

  function show(p: PhotoView) {
    setOpen(p);
    requestAnimationFrame(() => dialog.current?.showModal());
  }
  function drop(p: PhotoView) {
    const fd = new FormData();
    fd.set("photo", p.id);
    start(async () => {
      await deleteReportPhoto(fd);
      dialog.current?.close();
    });
  }

  if (!photos.length) return null;
  return (
    <>
      <ul className={cn("grid gap-2.5", size === "sm" ? "grid-cols-[repeat(auto-fill,minmax(84px,1fr))]" : "grid-cols-[repeat(auto-fill,minmax(150px,1fr))]")}>
        {photos.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => show(p)} className="group block w-full overflow-hidden rounded-lg border border-line bg-raised text-left">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={p.caption ?? "Photo du rapport"} className={cn("w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]", size === "sm" ? "aspect-square" : "aspect-[4/3]")} />
              {size === "md" && (
                <span className="block px-2.5 py-2">
                  <span className="block truncate text-[12.5px]">{p.caption ?? "Sans légende"}</span>
                  <span className="block truncate text-[11.5px] text-text-3">{p.meta}</span>
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="m-auto max-h-[calc(100dvh-32px)] w-[min(1000px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-line-strong bg-panel p-0 text-text backdrop:bg-black/75"
      >
        {open && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.src} alt={open.caption ?? "Photo du rapport"} className="max-h-[calc(100dvh-120px)] w-full bg-black object-contain" />
            <figcaption className="flex items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium">{open.caption ?? "Sans légende"}</span>
                <span className="block text-[12px] text-text-3">{open.meta}</span>
              </span>
              {open.canDelete && (
                <button type="button" onClick={() => drop(open)} disabled={pending} className="btn btn-ghost h-9 text-danger disabled:opacity-60">
                  <Trash2 aria-hidden className="size-4" />
                  Retirer
                </button>
              )}
              <button type="button" onClick={() => dialog.current?.close()} aria-label="Fermer" className="grid size-9 place-items-center rounded-full text-text-3 hover:bg-hover hover:text-text">
                <X aria-hidden className="size-4" />
              </button>
            </figcaption>
          </figure>
        )}
      </dialog>
    </>
  );
}
