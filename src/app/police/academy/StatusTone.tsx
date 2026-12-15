import { Badge } from "@/components/ui";
import type { CandidateStatus } from "./model";

const TONE = { "À contacter": "neutral", Contacté: "accent", "Entretien fait": "doj", Admis: "ok", Éliminé: "danger" } as const;

export function StatusTone({ status }: { status: CandidateStatus }) {
  return <Badge tone={TONE[status]}>{status}</Badge>;
}
