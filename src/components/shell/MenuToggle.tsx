"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

/** Petit écran : le menu latéral s'ouvre par-dessus la page. */
export function MenuToggle() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const [seen, setSeen] = useState(path);
  if (path !== seen) {
    setSeen(path);
    setOpen(false);
  }

  useEffect(() => {
    document.documentElement.dataset.nav = open ? "open" : "";
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        aria-expanded={open}
        aria-controls="menu-lateral"
        className="grid size-10 place-items-center rounded-md text-text-2 hover:bg-hover hover:text-text lg:hidden"
      >
        {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
      </button>
      {open && <div aria-hidden onClick={() => setOpen(false)} className="fixed inset-0 z-20 bg-black/55 lg:hidden" />}
    </>
  );
}
