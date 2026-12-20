import { Suspense } from "react";
import { MetroGate } from "./MetroGate";

export default function MetroLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <MetroGate>{children}</MetroGate>
    </Suspense>
  );
}
