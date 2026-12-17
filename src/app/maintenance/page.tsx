import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { maintenance } from "@/lib/service";
import { MaintenanceScreen } from "./MaintenanceScreen";

export const metadata: Metadata = { title: "Maintenance" };

async function State() {
  await connection();
  const m = await maintenance(true);
  return <MaintenanceScreen on={!!m?.on} message={m?.message} until={m?.until} />;
}

/** Page d'attente pendant une maintenance (publique : le proxy y envoie les agents). */
export default function MaintenancePage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
      <State />
    </Suspense>
  );
}
