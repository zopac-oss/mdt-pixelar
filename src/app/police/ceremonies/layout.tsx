import { Suspense } from "react";
import { Gate } from "@/components/Gate";

/** Cérémonies : réservées à la Supervisor team (SPV) et au Command Staff. */
export default function CeremoniesLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Gate rule="spv">{children}</Gate>
    </Suspense>
  );
}
