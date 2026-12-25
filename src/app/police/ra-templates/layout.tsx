import { Suspense } from "react";
import { Gate } from "@/components/Gate";

/** Templates de RA : écrits par la Supervisor team (SPV) et le Command Staff, utilisés par tous dans la rédaction. */
export default function RaTemplatesLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Gate rule="spv">{children}</Gate>
    </Suspense>
  );
}
