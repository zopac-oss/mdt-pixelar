import { Suspense } from "react";

/** Effectifs et fiches agents : accessibles à tous les utilisateurs connectés. */
export default function OrganizationLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={null}>{children}</Suspense>;
}