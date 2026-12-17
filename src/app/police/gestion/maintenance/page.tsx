import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate } from "@/components/Gate";
import { Badge, PageHeader } from "@/components/ui";
import { canToggleMaintenance, maintenance } from "@/lib/service";
import { requireMe } from "@/lib/me";
import Link from "next/link";
import { formatDateTime } from "@/lib/data";
import { MaintenanceForm } from "./MaintenanceForm";

export const metadata: Metadata = { title: "Maintenance" };

async function Maint() {
  const [m, me] = await Promise.all([maintenance(true), requireMe()]);
  return (
    <>
      <PageHeader
        title="Maintenance"
        description="Pendant une maintenance, les agents arrivent sur une page d'attente. Seul le Captain la lance ou l'arrête ; lui et le Command Staff gardent l'accès pour vérifier avant de rouvrir."
        actions={<Badge tone={m?.on ? "warn" : "ok"}>{m?.on ? "En maintenance" : "MDT ouvert"}</Badge>}
      />
      <div className="max-w-[640px]">
        {m?.updatedAt && (
          <p className="mb-3 text-[13px] text-text-3">
            Dernier changement le {formatDateTime(m.updatedAt)} par {m.updatedBy}.
          </p>
        )}
        {canToggleMaintenance(me.grade) ? (
          <MaintenanceForm on={!!m?.on} message={m?.message} until={m?.until} />
        ) : (
          <p className="card px-5 py-4 text-[13.5px] text-text-2">Seul le Captain peut mettre le MDT en maintenance ou le rouvrir.</p>
        )}
        <Link href="/maintenance" className="mt-4 inline-block text-[13px] text-accent-ink underline-offset-4 hover:underline">Voir la page d&apos;attente</Link>
      </div>
    </>
  );
}

export default function MaintenancePage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">
        <Maint />
      </Gate>
    </Suspense>
  );
}
