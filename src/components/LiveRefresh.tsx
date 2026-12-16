"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
  Recharge les données de la page toutes les `seconds` secondes, pour voir ce que les collègues ajoutent.
  En pause quand l'onglet est caché, pendant une saisie ou quand une fenêtre est ouverte.
*/
export function LiveRefresh({ seconds = 15 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const busy = () => {
      const el = document.activeElement as HTMLElement | null;
      const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
      return document.hidden || typing || !!document.querySelector("dialog[open]");
    };
    const id = setInterval(() => {
      if (!busy()) router.refresh();
    }, seconds * 1000);
    const back = () => {
      if (!document.hidden) router.refresh();
    };
    document.addEventListener("visibilitychange", back);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", back);
    };
  }, [router, seconds]);
  return null;
}
