"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { saveDocImage } from "../actions";

export type Preset = { file: string; label: string; kind: "stamp" | "watermark" };

/** SVG du modèle → PNG 400 px (le format que gardent les documents). */
async function toPng(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const k = 400 / Math.max(img.naturalWidth, img.naturalHeight);
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * k);
  c.height = Math.round(img.naturalHeight * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}

/** Modèles prêts : un clic les pose comme tampon ou filigrane du service. */
export function StampGallery({ presets }: { presets: Preset[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string>();
  const use = (p: Preset) =>
    start(async () => {
      const form = new FormData();
      form.set("name", p.kind);
      form.set("data", await toPng(`/tampons/${p.file}`));
      const r = await saveDocImage({}, form);
      setMsg(r.error ?? `${p.label} : posé comme ${p.kind === "stamp" ? "tampon" : "filigrane"} du service.`);
      router.refresh();
    });

  return (
    <div>
      {msg && <p role="status" className="mb-3 rounded-md bg-accent-soft px-3 py-2 text-[13px]">{msg}</p>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {presets.map((p) => (
          <li key={p.file} className="card flex flex-col items-center gap-2 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/tampons/${p.file}`} alt="" className="aspect-square w-full max-w-[150px] rounded-md bg-white object-contain p-2" />
            <p className="text-center text-[12.5px] font-medium">{p.label}</p>
            <div className="flex w-full gap-1.5">
              <button type="button" disabled={pending} onClick={() => use(p)} className="btn btn-ghost min-h-9 min-w-0 flex-1 justify-center !px-2 text-[12.5px] !whitespace-normal disabled:opacity-50">
                {p.kind === "stamp" ? "Utiliser en tampon" : "Utiliser en filigrane"}
              </button>
              <a href={`/tampons/${p.file}`} download aria-label={`Télécharger ${p.label}`} title="Télécharger" className="btn btn-ghost size-9 shrink-0 justify-center !px-0">
                <Download size={15} strokeWidth={2.2} aria-hidden />
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
