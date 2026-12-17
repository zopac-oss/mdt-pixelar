"use client";

import { useActionState, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { FormMessage } from "@/components/form";
import { imagesOf, usePhotoPaste } from "@/components/photo-paste";
import { saveDocImage, type GestionState } from "../actions";

/** Image réduite (côté le plus long : 400 px), en PNG pour garder la transparence. */
async function toPng(file: File, wide?: boolean): Promise<string> {
  const bmp = await createImageBitmap(file);
  // Fond d'accueil : 1920 px de large, en JPEG (une photo n'a pas besoin de transparence)
  const k = wide ? Math.min(1, 1920 / bmp.width) : Math.min(1, 400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return wide ? c.toDataURL("image/jpeg", 0.82) : c.toDataURL("image/png");
}

export function DocImageForm({ name, title, hint, current, fallback, wide }: { name: string; title: string; hint: string; current: boolean; fallback: string; /** Photo de fond (large, JPEG) */ wide?: boolean }) {
  const [data, setData] = useState("");
  const [ver, setVer] = useState(0);
  const [state, action, pending] = useActionState<GestionState, FormData>(async (prev, form) => {
    const r = await saveDocImage(prev, form);
    if (r.ok) {
      setData("");
      setVer((v) => v + 1);
    }
    return r;
  }, {});
  const [error, setError] = useState<string>();
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const take = async (files: File[]) => {
    const img = imagesOf(files)[0];
    if (!img) return setError("Aucune image dans la sélection.");
    try {
      setData(await toPng(img, wide));
      setError(undefined);
    } catch {
      setError("Image illisible.");
    }
  };
  usePhotoPaste(box, (f) => void take(f));
  // L'image enregistrée est relue après chaque envoi
  const src = data || `/api/service-image/${name}?v=${ver}`;

  return (
    <div ref={box} data-photo-zone={name} className={wide ? "card flex flex-col gap-4 p-5" : "card flex flex-col gap-4 p-5 sm:flex-row"}>
      <button
        type="button"
        onClick={() => file.current?.click()}
        aria-label={`Choisir l'image : ${title}`}
        className={wide ? "grid aspect-video w-full shrink-0 place-items-center overflow-hidden rounded-[12px] border border-dashed border-line-strong bg-raised transition-colors duration-150 hover:border-accent" : "grid size-28 shrink-0 place-items-center overflow-hidden rounded-[12px] border border-dashed border-line-strong bg-white/95 transition-colors duration-150 hover:border-accent"}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className={wide ? "size-full object-cover" : "max-h-24 max-w-24 object-contain"} />
      </button>
      <form action={action} className="min-w-0 flex-1 space-y-2">
        <input type="hidden" name="name" value={name} />
        <input type="hidden" name="data" value={data} />
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => void take([...(e.currentTarget.files ?? [])])} />
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3 className="text-[14px] font-semibold">{title}</h3>
          <span className="text-[12px] text-text-3">{current || data ? (data ? "Nouvelle image, pas encore enregistrée" : "Image du service") : fallback}</span>
        </div>
        <p className="text-[13px] text-text-2">{hint}</p>
        <p className="flex items-center gap-1.5 text-[12.5px] text-text-3">
          <ImagePlus size={14} aria-hidden /> Cliquez sur l&apos;aperçu, ou collez une image ici (Ctrl+V).{wide ? "" : " Fond transparent de préférence."}
        </p>
        {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
        <FormMessage state={state} />
        <div className="flex flex-wrap gap-2 pt-1">
          <button type="submit" disabled={!data || pending} className="btn btn-primary h-9 disabled:opacity-50">
            {pending ? "Un instant…" : "Enregistrer l'image"}
          </button>
          {current && !data && (
            <button type="submit" disabled={pending} className="btn btn-ghost h-9">
              Retirer
            </button>
          )}
          {data && (
            <button type="button" onClick={() => setData("")} className="btn btn-ghost h-9">
              Annuler
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
