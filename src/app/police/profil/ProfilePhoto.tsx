"use client";

import { useEffect, useState, useTransition } from "react";
import { Camera, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui";
import { shrinkPhoto } from "../citizens/photo";
import { setMyPhoto } from "./actions";

/** Photo de profil : clic ou Ctrl+V, enregistrée tout de suite. */
export function ProfilePhoto({ name, photo }: { name: string; photo?: string }) {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const save = (value: string) =>
    start(async () => {
      const r = await setMyPhoto(value);
      setError(r.error);
    });

  const take = async (blob?: Blob | null) => {
    if (!blob || !blob.type.startsWith("image/")) return setError("Ce n'est pas une image.");
    try {
      save(await shrinkPhoto(blob));
    } catch {
      setError("Image illisible.");
    }
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input, textarea, [contenteditable]")) return;
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
      if (!item) return;
      e.preventDefault();
      void take(item.getAsFile());
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  return (
    <div className="flex flex-col items-center gap-1.5">
      <label className={`group relative cursor-pointer rounded-full ${pending ? "opacity-60" : ""}`} title="Changer la photo (clic ou Ctrl+V)">
        <Avatar name={name} photo={photo} size={72} />
        <span className="absolute inset-0 grid place-items-center rounded-full bg-bg/60 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          <Camera aria-hidden className="size-5" />
        </span>
        <input type="file" accept="image/*" className="sr-only" aria-label="Changer la photo de profil" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {photo && (
        <button type="button" onClick={() => save("")} className="inline-flex items-center gap-1 text-[12px] text-text-3 hover:text-danger">
          <Trash2 aria-hidden className="size-3.5" /> Retirer
        </button>
      )}
      {error && <p className="text-[12px] text-danger">{error}</p>}
    </div>
  );
}
