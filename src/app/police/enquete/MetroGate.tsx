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
  // Un pôle ne s'ouvre qu'avec son rôle : le réglage « Voir » des Permissions ne le contourne pas
  if (pole) return <Refused pole={pole} />;
  const path = (await headers()).get("x-mdt-path") ?? "";
  const page = pageOf(path, NAV.flatMap((g) => g.items.map((i) => i.href)));
  if (me && ruleOf(await permRules(), me.grade, page, "view") === 1) return children;
  return <Refused />;
}

function Refused({ pole }: { pole?: string }) {
  const p = platoon(pole);
  return (
    <div className="mx-auto mt-16 max-w-[460px] card p-7 text-center">
      <span className="mx-auto grid size-11 place-items-center rounded-md border border-line-strong bg-raised text-accent">
        <Lock aria-hidden className="size-5" />
      </span>
      <h1 className="mt-4 text-[17px] font-semibold">Accès réservé</h1>
      <p className="mt-2 text-[13.5px] text-text-2">
        {p
          ? `Cette partie est réservée aux agents qui ont le rôle « ${p.role} » (${p.name}, ${p.unit}). Le chef de pôle, le commandement de la Metro ou Gestion des agents peut vous le donner.`
          : "Cette partie est réservée aux membres de la Metropolitan Division. Un gradé peut vous ajouter à la division depuis Command Staff."}
      </p>
    </div>
  );
}
