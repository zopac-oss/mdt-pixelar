import { Suspense } from "react";
import { MetroGate } from "../MetroGate";

/** Outil d'enquête : réservé au C Platoon (et au commandement de la Metro). */
export default function PoleCLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <MetroGate pole="c">{children}</MetroGate>
    </Suspense>
  );
}
