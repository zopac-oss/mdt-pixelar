"use client";

import { useFormStatus } from "react-dom";
import { MapPinCheck } from "lucide-react";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-ghost relative z-[1] h-8 shrink-0 gap-1.5 px-3 text-[12.5px]">
      <MapPinCheck aria-hidden className="size-3.5" />
      {pending ? "…" : "Pointer"}
    </button>
  );
}

/** Bouton « Pointer » : note le passage du porteur du bracelet. */
export function CheckInButton({ action }: { action: () => Promise<void> }) {
  return (
    <form action={action}>
      <Submit />
    </form>
  );
}
