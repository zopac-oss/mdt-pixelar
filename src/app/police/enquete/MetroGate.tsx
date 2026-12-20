import { Lock } from "lucide-react";
import { headers } from "next/headers";
import { getMe } from "@/lib/me";
import { NAV } from "@/lib/nav";
import { pageOf, permRules, ruleOf } from "@/lib/service";
import { canSeePole, metroAccess } from "./access";
import { platoon } from "./poles/platoons";

/**
 * Bloque une partie de la Metro côté serveur : toute la division, ou un pôle (`pole="c"` pour les outils d'enquête).
 * Comme ailleurs, le réglage « Voir » des Permissions peut ouvrir la page à un grade.
 */
export async function MetroGate({ pole, children }: { pole?: string; children: React.ReactNode }) {
  const me = await getMe();
  const a = await metroAccess(me);
  if (pole ? canSeePole(a, pole) : a.inMetro) return children;
  const path = (await headers()).get("x-mdt-path") ?? "";
  const page = pageOf(path, NAV.flatMap((g) => g.items.map((i) => i.href)));
  if (me && ruleOf(await permRules(), me.grade, page, "view") === 1) return children;
  const p = platoon(pole);
  return (
    <div className="mx-auto mt-16 max-w-[460px] card p-7 text-center">
      <span className="mx-auto grid size-11 place-items-center rounded-md border border-line-strong bg-raised text-accent">
        <Lock aria-hidden className="size-5" />
      </span>
      <h1 className="mt-4 text-[17px] font-semibold">Accès réservé</h1>
      <p className="mt-2 text-[13.5px] text-text-2">
        {p
          ? `Cette partie est réservée au ${p.name} (${p.unit}). Le chef de pôle ou le commandement de la Metro peut vous y ajouter.`
          : "Cette partie est réservée aux membres de la Metropolitan Division. Un gradé peut vous ajouter à la division depuis Command Staff."}
      </p>
    </div>
  );
}
