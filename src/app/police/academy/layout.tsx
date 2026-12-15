import { Suspense } from "react";
import { Gate } from "@/components/Gate";

export default function AcademyLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Gate rule={{ division: "Police Academy" }}>{children}</Gate>
    </Suspense>
  );
}
