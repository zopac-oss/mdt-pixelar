import { Suspense } from "react";
import { MetroGate } from "../MetroGate";
import { PoleCBar } from "../poles/PoleCBar";

/** Outil d'enquête intégré au Platoon C : réservé au Platoon C (et au commandement de la Metro). */
export default function DispatchLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <MetroGate pole="c">
        <PoleCBar />
        {children}
      </MetroGate>
    </Suspense>
  );
}
