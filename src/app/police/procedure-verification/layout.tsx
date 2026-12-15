import { Suspense } from "react";
import { Gate } from "@/components/Gate";

export default function ReviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Gate rule="review">{children}</Gate>
    </Suspense>
  );
}
