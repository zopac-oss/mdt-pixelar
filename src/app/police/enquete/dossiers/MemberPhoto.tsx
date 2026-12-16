"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { imagesOf } from "@/components/photo-paste";
import { shrinkPhoto } from "../../citizens/photo";
import { setMemberPhoto } from "./actions";

const btn = "grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text disabled:opacity-50";

/** Ajouter ou supprimer la photo d'un membre du dossier. */
export function MemberPhoto({ file, citizen, hasPhoto }: { file: string; citizen: string; hasPhoto: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const upload = (f?: File) =>
    f &&
    start(async () => {
      const res = await setMemberPhoto(file, citizen, await shrinkPhoto(f));
      setError(res.error ?? "");
    });
  return (
    <>
      <button type="button" disabled={pending} onClick={() => input.current?.click()} aria-label="Ajouter une photo" title="Ajouter une photo" className={btn}>
        <ImagePlus aria-hidden className="size-4" />
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { upload(imagesOf(e.target.files)[0]); e.target.value = ""; }} />
      {hasPhoto && (
        <button
          type="button"
          disabled={pending}
          onClick={() => start(async () => void (await setMemberPhoto(file, citizen, "")))}
          aria-label="Supprimer cette photo"
          title="Supprimer cette photo"
          className={btn + " hover:text-danger"}
        >
          <Trash2 aria-hidden className="size-4" />
        </button>
      )}
      {error && <span role="alert" className="text-[12px] text-danger">{error}</span>}
    </>
  );
}
