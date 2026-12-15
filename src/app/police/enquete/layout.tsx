import { Suspense } from "react";
import { Gate } from "@/components/Gate";

export default function MetroLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Gate rule={{ division: "Metropolitan Division" }}>{children}</Gate>
    </Suspense>
  );
}
