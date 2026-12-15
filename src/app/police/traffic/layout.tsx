import { Suspense } from "react";
import { Gate } from "@/components/Gate";

export default function TrafficLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Gate rule={{ division: "Traffic Division" }}>{children}</Gate>
    </Suspense>
  );
}
