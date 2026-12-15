import { Suspense } from "react";
import { Gate } from "@/components/Gate";

export default function AgentIncidentsLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">{children}</Gate>
    </Suspense>
  );
}
