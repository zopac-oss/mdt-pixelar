"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Trash2, X } from "lucide-react";
import { shrinkPhoto } from "@/app/police/citizens/photo";
import { addReportPhoto, deleteReportPhoto } from "../photo-actions";
import { cn } from "@/lib/cn";
import { imagesOf, usePhotoPaste } from "@/components/photo-paste";

export type PhotoView = { id: string; src: string; caption?: string; meta: string; canDelete: boolean };

/** Côté le plus long d'une photo de preuve, en pixels. */
const MAX = 1280;
/** Photos préparées au plus avant un envoi. */
const MAX_AT_ONCE = 12;

/**
 * Ajout de photos : bouton (plusieurs fichiers d'un coup), glisser-déposer ou Ctrl+V.
 * Les photos sont réduites dans le navigateur ; chacune peut recevoir une légende avant l'envoi.
 */
export function PhotoAdd({ reportId, target, label = "Ajouter des photos", compact = false, main = false }: { reportId: string; target: string; label?: string; compact?: boolean; main?: boolean }) {
  const [items, setItems] = useState<{ key: number; src: string; caption: string }[]>([]);
  const [error, setError] = useState<string>();
  const [over, setOver] = useState(false);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  async function take(files: File[]) {
    setError(undefined);
    const images = imagesOf(files);
    if (!images.length) return setError("Aucune image dans la sélection.");
    const next: typeof items = [];
    for (const f of images.slice(0, MAX_AT_ONCE)) {
      try {
        next.push({ key: seq.current++, src: await shrinkPhoto(f, MAX, 0.8), caption: "" });
      } catch {
        setError("Une image est illisible.");
      }
    }
    if (images.length > MAX_AT_ONCE) setError(`${MAX_AT_ONCE} photos au plus à la fois.`);
    setItems((old) => [...old, ...next].slice(0, MAX_AT_ONCE));
  }
  usePhotoPaste(zone, (f) => void take(f));

  function save() {
    start(async () => {
      for (const it of items) {
        const fd = new FormData();
        fd.set("id", reportId);
        fd.set("target", target);
        fd.set("src", it.src);
        fd.set("caption", it.caption);
        const res = await addReportPhoto(fd);
        if (res.error) return setError(res.error);
        setItems((old) => old.filter((x) => x.key !== it.key));
      }
    });
  }

  return (
    <div ref={zone} data-photo-zone={main ? "main" : ""} className="space-y-2">
      {!!items.length && (
        <div className="space-y-2 rounded-xl border border-line-strong bg-raised/50 p-3">
          <ul className="space-y-2">
            {items.map((it) => (
              <li key={it.key} className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.src} alt="Aperçu" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
                <input
                  value={it.caption}
                  onChange={(e) => setItems((old) => old.map((x) => (x.key === it.key ? { ...x, caption: e.target.value } : x)))}
                  maxLength={140}
                  aria-label="Légende (facultatif)"
                  placeholder="Légende (facultatif)"
                  className="h-9 min-w-0 flex-1 rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent"
                />
                <button type="button" onClick={() => setItems((old) => old.filter((x) => x.key !== it.key))} aria-label="Enlever cette photo" className="grid size-9 shrink-0 place-items-center rounded-full text-text-3 hover:bg-hover hover:text-text">
                  <X aria-hidden className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={save} disabled={pending} className="btn btn-primary h-9 disabled:opacity-60">
              {pending ? "Envoi…" : items.length > 1 ? `Enregistrer les ${items.length} photos` : "Enregistrer la photo"}
            </button>
            <button type="button" onClick={() => setItems([])} disabled={pending} className="btn btn-ghost h-9">
              Annuler
            </button>
          </div>
        </div>
      )}
      <div
        role="button"
        tabIndex={0}
        aria-label={`${label}. Entrée pour choisir des fichiers, Ctrl+V pour coller une image.`}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), input.current?.click())}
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
          "flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed text-text-2 transition-colors duration-150 outline-none hover:border-line-strong hover:text-text focus-visible:border-accent",
          compact ? "h-9 px-3 text-[12.5px]" : "h-24 flex-col text-[13px]",
          over ? "border-accent bg-accent-soft" : "border-line",
        )}
      >
        <ImagePlus aria-hidden className={compact ? "size-4" : "size-5"} />
        <span>
          {label}
          {compact ? (
            <span className="text-text-3"> · fichier ou Ctrl+V</span>
          ) : (
            <span className="block text-center text-[12px] text-text-3">Choisir un ou plusieurs fichiers, glisser les images ou Ctrl+V</span>
          )}
        </span>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          void take([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {error && <p className="text-[12.5px] text-danger">{error}</p>}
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
