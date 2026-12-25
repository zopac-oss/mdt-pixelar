"use client";

import { useRef, useState, useTransition } from "react";
import { FingerprintPattern, ImagePlus, Trash2 } from "lucide-react";
import { ConfirmAction } from "@/components/ConfirmAction";
import { imagesOf, usePhotoPaste } from "@/components/photo-paste";
import { Panel } from "@/components/ui";
import { cn } from "@/lib/cn";
import { setFingerprint } from "../actions";
import { shrinkPhoto } from "../photo";

/** Empreintes du citoyen : une photo, choisie dans un fichier, glissée ou collée avec Ctrl+V. */
export function FingerprintPhoto({ id, name, src, detail }: { id: string; name: string; src?: string; detail?: string }) {
  const [error, setError] = useState<string>();
  const [over, setOver] = useState(false);
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);

  const save = (next: string | null) =>
    start(async () => {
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
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`Empreintes de ${name}`} className={cn("max-h-[min(56dvh,560px)] w-full rounded-[var(--radius)] border bg-black object-contain", over ? "border-accent" : "border-line")} />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {detail && <p className="min-w-0 flex-1 basis-48 text-[12.5px] text-text-3">{detail}</p>}
              <button type="button" disabled={pending} onClick={() => file.current?.click()} className="btn btn-ghost h-10">
                <ImagePlus aria-hidden className="size-4" />
                Remplacer
              </button>
              <ConfirmAction action={async () => save(null)} ask="Retirer les empreintes ?" className="btn btn-ghost h-10 text-danger">
                <Trash2 aria-hidden className="size-4" />
                Retirer
              </ConfirmAction>
            </div>
          </>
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
