"use client";

import { useRef, useState, useTransition } from "react";
import { FingerprintPattern, ImagePlus, Maximize2, Minimize2, Trash2 } from "lucide-react";
import { ConfirmAction } from "@/components/ConfirmAction";
import { imagesOf, usePhotoPaste } from "@/components/photo-paste";
import { Panel } from "@/components/ui";
import { cn } from "@/lib/cn";
import { setFingerprint } from "../actions";
import { shrinkPhoto } from "../photo";

/** Empreintes du citoyen : une photo, choisie dans un fichier, glissée ou collée avec Ctrl+V. */
export function FingerprintPhoto({ id, name, src, by, at }: { id: string; name: string; src?: string; by?: string; at?: string }) {
  const [error, setError] = useState<string>();
  const [over, setOver] = useState(false);
  const [zoom, setZoom] = useState(false);
  // Image large : elle occupe déjà toute la place, il n'y a rien à agrandir
  const [wide, setWide] = useState(false);
  const measure = (img: HTMLImageElement | null) => {
    if (img?.naturalWidth) setWide(img.naturalWidth >= img.naturalHeight);
  };
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);

  const save = (next: string | null) =>
    start(async () => {
      setZoom(false);
      try {
        setError((await setFingerprint(id, next)).error);
      } catch {
        setError("Les empreintes n'ont pas été enregistrées, réessayez.");
      }
    });

  const take = async (f?: File) => {
    if (!f) return setError("Ce n'est pas une image.");
    try {
      save(await shrinkPhoto(f, 1000, 0.8, "#fff"));
    } catch {
      setError("Image illisible.");
    }
  };
  usePhotoPaste(box, (f) => void take(f[0]));

  return (
    <Panel title="Empreintes" icon={FingerprintPattern}>
      {/* Zone « main », placée avant la photo d'identité dans la page : sur cet onglet, Ctrl+V vise les empreintes */}
      <div
        ref={box}
        data-photo-zone="main"
        className={cn("px-5 pb-5", pending && "opacity-60")}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void take(imagesOf(e.dataTransfer.files)[0]);
        }}
      >
        {src ? (
          // Le document garde ses proportions, sans bandes autour : les informations se placent à sa droite, ou dessous s'il est large
          <div className="relative isolate flex flex-wrap gap-x-7 gap-y-5 overflow-hidden rounded-[var(--radius)] border border-line bg-bg/60 p-4 sm:p-5">
            <FingerprintPattern aria-hidden strokeWidth={0.9} className="pointer-events-none absolute -right-10 -bottom-14 -z-10 size-80 text-accent opacity-[0.07]" />
            <button
              type="button"
              disabled={wide}
              onClick={() => setZoom(!zoom)}
              aria-label={zoom ? "Réduire les empreintes" : "Agrandir les empreintes"}
              className={cn("block max-w-full overflow-hidden rounded-[var(--radius-sm)] shadow-[0_14px_36px_rgba(0,0,0,0.5)] ring-1", zoom && "mx-auto w-full max-w-[1000px]", over ? "ring-accent" : "ring-line-strong")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={measure} onLoad={(e) => measure(e.currentTarget)} src={src} alt={`Empreintes de ${name}`} className={cn("block", zoom ? "h-auto w-full" : "max-h-[clamp(280px,calc(100dvh-300px),680px)] max-w-full")} />
            </button>
            <div className={cn("flex min-w-0 flex-1 basis-44 flex-col gap-5", zoom && "order-first basis-full")}>
              <dl className={cn("grid gap-4", zoom && "sm:grid-cols-3")}>
                {([["Citoyen", name], ["Ajoutées par", by], ["Date d'ajout", at]] as const).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[12.5px] text-text-3">{k}</dt>
                    <dd className="tabular mt-0.5 text-[14.5px]">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap gap-2">
                {!wide && (
                  <button type="button" onClick={() => setZoom(!zoom)} className="btn btn-primary h-10">
                    {zoom ? <Minimize2 aria-hidden className="size-4" /> : <Maximize2 aria-hidden className="size-4" />}
                    {zoom ? "Réduire" : "Agrandir"}
                  </button>
                )}
                <button type="button" disabled={pending} onClick={() => file.current?.click()} className="btn btn-ghost h-10">
                  <ImagePlus aria-hidden className="size-4" />
                  Remplacer
                </button>
                <ConfirmAction action={async () => save(null)} ask="Retirer les empreintes ?" className="btn btn-ghost h-10 text-danger">
                  <Trash2 aria-hidden className="size-4" />
                  Retirer
                </ConfirmAction>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() => file.current?.click()}
            className={cn(
              "flex h-64 w-full flex-col items-center justify-center gap-2 rounded-[var(--radius)] border border-dashed bg-raised px-4 text-center transition-colors duration-150 hover:border-accent",
              over ? "border-accent bg-accent-soft" : "border-line-strong",
            )}
          >
            <FingerprintPattern aria-hidden className="size-10 text-text-3" />
            <span className="text-[14px] font-medium">{pending ? "Enregistrement…" : "Ajouter la photo des empreintes"}</span>
            <span className="text-[12.5px] text-text-3">Choisir un fichier, glisser ou Ctrl+V</span>
          </button>
        )}
        <input
          ref={file}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            void take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {error && <p role="alert" className="mt-2 text-[12.5px] text-danger">{error}</p>}
      </div>
    </Panel>
  );
}
