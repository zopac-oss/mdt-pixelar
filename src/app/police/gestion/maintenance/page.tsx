import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate } from "@/components/Gate";
import { Badge, PageHeader } from "@/components/ui";
import { maintenance } from "@/lib/service";
import { formatDateTime } from "@/lib/data";
import { MaintenanceForm } from "./MaintenanceForm";

export const metadata: Metadata = { title: "Maintenance" };

async function Maint() {
  const m = await maintenance(true);
  return (
    <>
      <PageHeader
        title="Maintenance"
        description="Pendant une maintenance, les agents arrivent sur une page d'attente. Le commandement (Lieutenant, Captain, Sheriff adjoint, Sheriff) garde l'accès pour vérifier avant de rouvrir."
        actions={<Badge tone={m?.on ? "warn" : "ok"}>{m?.on ? "En maintenance" : "MDT ouvert"}</Badge>}
      />
      <div className="max-w-[640px]">
        {m?.updatedAt && (
          <p className="mb-3 text-[13px] text-text-3">
            Dernier changement le {formatDateTime(m.updatedAt)} par {m.updatedBy}.
          </p>
        )}
        <MaintenanceForm on={!!m?.on} message={m?.message} until={m?.until} />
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
