import { Lock } from "lucide-react";
import { headers } from "next/headers";
import { canFlagCitizen, canReview, getMe, inDivision, isHighRank, isOfficer } from "@/lib/me";
import { NAV } from "@/lib/nav";
import { pageOf, permRules, ruleOf } from "@/lib/service";

export type GateRule = { division: string } | { role: string } | "review" | "spv" | "high" | "officer";

const MESSAGES = {
  review: "Cette partie est réservée à la DOJ Division.",
  spv: "Cette partie est réservée à la Supervisor team (SPV) et au Command Staff.",
  high: "Cette partie est réservée au Command Staff et aux Lieutenants et plus.",
  officer: "Cette partie est réservée aux Officers et plus.",
};

/** Bloque une partie du MDT côté serveur, pas seulement dans le menu. */
export async function Gate({ rule, children }: { rule: GateRule; children: React.ReactNode }) {
  const me = await getMe();
  const ok = rule === "review" ? canReview(me) : rule === "high" ? isHighRank(me) : rule === "spv" ? canFlagCitizen(me) : rule === "officer" ? isOfficer(me) : "role" in rule ? !!me?.roles.includes(rule.role) : inDivision(me, rule.division);
  if (ok) return children;
  // Le commandement peut ouvrir la page à un grade (Permissions, niveau « Voir »)
  const path = (await headers()).get("x-mdt-path") ?? "";
  const page = pageOf(path, NAV.flatMap((g) => g.items.map((i) => i.href)));
  if (me && ruleOf(await permRules(), me.grade, page, "view") === 1) return children;
  return (
    <div className="mx-auto mt-16 max-w-[460px] card p-7 text-center">
      <span className="mx-auto grid size-11 place-items-center rounded-md border border-line-strong bg-raised text-accent">
        <Lock aria-hidden className="size-5" />
      </span>
      <h1 className="mt-4 text-[17px] font-semibold">Accès réservé</h1>
      <p className="mt-2 text-[13.5px] text-text-2">
        {typeof rule === "object" && "role" in rule
          ? `Cette partie est réservée au rôle ${rule.role}. Un gradé peut vous le donner depuis Gestion des agents.`
          : typeof rule === "object"
          ? `Cette partie est réservée aux membres de la ${rule.division}. Un gradé peut vous ajouter à la division depuis Command Staff.`
          : MESSAGES[rule]}
      </p>
    </div>
  );
}
