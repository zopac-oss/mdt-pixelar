import { Badge } from "@/components/ui";
import { cn } from "@/lib/cn";
import { GROUP_COLOR, type CandidateStatus } from "./model";

const TONE = {
  "À contacter": "neutral",
  Contacté: "accent",
  "Entretien fait": "doj",
  "En cours de notation": "warn",
  "P.A validé": "ok",
  Éliminé: "danger",
} as const;

export function StatusTone({ status }: { status: CandidateStatus }) {
  return <Badge tone={TONE[status]}>{status}</Badge>;
}

/** Oui / Non, en vert ou en gris. */
export function YesNo({ on }: { on: boolean }) {
  return <Badge tone={on ? "ok" : "neutral"}>{on ? "Oui" : "Non"}</Badge>;
}

/** Pastille de couleur du groupe de formation. */
export function GroupDot({ group, className }: { group?: string; className?: string }) {
  return (
    <span
      title={group ? `Groupe ${group}` : "Sans groupe"}
      className={cn("inline-block size-3 shrink-0 rounded-full", !group && "border border-line-strong", className)}
      style={group ? { background: GROUP_COLOR[group] } : undefined}
    >
      <span className="sr-only">{group ? `Groupe ${group}` : "Sans groupe"}</span>
    </span>
  );
}
