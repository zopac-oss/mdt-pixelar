import { Lock } from "lucide-react";
import { canReview, getMe, inDivision, isHighRank } from "@/lib/me";

export type GateRule = { division: string } | "review" | "high";

const MESSAGES = {
  review: "Cette partie est réservée aux gradés (Sergeant I et plus, Supervisor, Vérification procédure, Command Staff).",
  high: "Cette partie est réservée au Command Staff et aux Lieutenants et plus.",
};

/** Bloque une partie du MDT côté serveur, pas seulement dans le menu. */
export async function Gate({ rule, children }: { rule: GateRule; children: React.ReactNode }) {
  const me = await getMe();
  const ok = rule === "review" ? canReview(me) : rule === "high" ? isHighRank(me) : inDivision(me, rule.division);
  if (ok) return children;
  return (
    <div className="mx-auto mt-16 max-w-[460px] rounded-[var(--radius-lg)] border border-line bg-panel p-7 text-center">
      <span className="mx-auto grid size-11 place-items-center rounded-md border border-line-strong bg-raised text-accent">
        <Lock aria-hidden className="size-5" />
      </span>
      <h1 className="mt-4 text-[17px] font-semibold">Accès réservé</h1>
      <p className="mt-2 text-[13.5px] text-text-2">
        {typeof rule === "object"
          ? `Cette partie est réservée aux membres de la ${rule.division}. Un gradé peut vous ajouter à la division depuis Command Staff.`
          : MESSAGES[rule]}
      </p>
    </div>
  );
}
