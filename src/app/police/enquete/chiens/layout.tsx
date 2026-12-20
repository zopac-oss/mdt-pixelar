import { Suspense } from "react";
import { MetroGate } from "../MetroGate";

/** Fiches des chiens : réservées au K9 Platoon. */
export default function DogsLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <MetroGate pole="k9">{children}</MetroGate>
    </Suspense>
  );
}
