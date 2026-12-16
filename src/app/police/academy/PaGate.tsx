import { Suspense } from "react";
import { Gate, type GateRule } from "@/components/Gate";

export function PaGate({ rule = { division: "Police Academy" }, children }: { rule?: GateRule; children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Gate rule={rule}>{children}</Gate>
    </Suspense>
  );
}
