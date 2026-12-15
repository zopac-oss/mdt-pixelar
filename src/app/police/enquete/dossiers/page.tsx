import type { Metadata } from "next";
import { DemoNotice } from "@/components/DemoNotice";
import Link from "next/link";
import { formatDateTime, fullName, getAgent, getCitizen, getGroup, metroCases } from "@/lib/data/demo";
import { Badge, PageHeader } from "@/components/ui";
import { NoticeButton } from "@/components/NoticeButton";

export const metadata: Metadata = { title: "Dossiers Metro" };

export default function MetroCasesPage() {
  return (
    <>
      <PageHeader title="Dossiers d'enquête" description="Réservés aux agents de Metro." actions={<NoticeButton variant="primary">Ouvrir un dossier</NoticeButton>} />
      <DemoNotice />
      <ul className="space-y-4">
        {metroCases.map((d) => {
          const lead = getAgent(d.leadId);
          const group = d.groupId ? getGroup(d.groupId) : undefined;
          return (
            <li key={d.id} className="rounded-[var(--radius-lg)] border border-line bg-panel p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-[12.5px] text-text-3">{d.number}</span>
                <h2 className="min-w-0 flex-1 text-[15px] font-semibold">{d.title}</h2>
                <Badge tone={d.status === "Ouvert" ? "accent" : d.status === "Suspendu" ? "warn" : "neutral"}>{d.status}</Badge>
              </div>
              <p className="mt-2 max-w-[75ch] text-[13.5px] text-text-2">{d.notes}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-3.5 text-[13px] text-text-2">
                <span>Responsable : {lead ? fullName(lead) : "—"}</span>
                {group && (
                  <span className="inline-flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: group.color }} />
                    {group.name}
                  </span>
                )}
                <span className="flex flex-wrap gap-2">
                  {d.suspectIds.length ? d.suspectIds.map((id) => {
                    const c = getCitizen(id);
                    return c ? (
                      <Link key={id} href={`/police/citizens/${id}`} className="rounded-md bg-raised px-2 py-0.5 text-text hover:bg-hover">
                        {fullName(c)}
                      </Link>
                    ) : null;
                  }) : <span className="text-text-3">Aucun suspect</span>}
                </span>
                <span className="ml-auto text-[12.5px] text-text-3">Mis à jour le {formatDateTime(d.updated)}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
