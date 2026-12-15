import type { Metadata } from "next";
import { formatDate } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { listCandidates, listPaSessions, paSettings } from "../data";
import { CANDIDATE_STATUSES, candidateStatus, scoreOf } from "../model";
import { StatusTone } from "../StatusTone";

export const metadata: Metadata = { title: "Candidatures" };

export default async function CandidatesPage() {
  const [candidates, sessions, settings] = await Promise.all([listCandidates(), listPaSessions(), paSettings()]);
  const sessionName = new Map(sessions.map((s) => [s.id, s.name]));
  const waiting = candidates.filter((c) => !c.decision).length;
  return (
    <>
      <PageHeader title="Candidatures" description={`${waiting} candidature${waiting > 1 ? "s" : ""} en attente de décision, toutes sessions confondues. Ajoutez un candidat depuis sa session.`} />
      <DataTable
        searchPlaceholder="Nom, pseudo Discord ou session"
        filters={CANDIDATE_STATUSES}
        columns={[{ label: "Candidat" }, { label: "Session" }, { label: "Discord" }, { label: "Reçue le" }, { label: "Score", align: "right" }, { label: "Statut", align: "right" }]}
        rows={candidates.map((c) => {
          const s = scoreOf(c, settings);
          const st = candidateStatus(c);
          return {
            id: c.id,
            href: `/police/academy/candidats/${c.id}`,
            filter: st,
            search: `${c.firstName} ${c.lastName} ${c.discord} ${sessionName.get(c.sessionId) ?? ""}`,
            cells: [
              <span key="n" className="font-medium">{c.firstName} {c.lastName}</span>,
              sessionName.get(c.sessionId) ?? "—",
              <span key="d" className="ident text-[12.5px] text-text-2">{c.discord}</span>,
              <span key="r" className="ident text-[12.5px] text-text-2">{formatDate(c.createdAt)}</span>,
              <span key="s" className="ident">{Object.keys(c.scores).length ? `${s.pct} %` : "—"}</span>,
              <StatusTone key="t" status={st} />,
            ],
          };
        })}
        empty="Aucune candidature. Créez une session puis ajoutez-y les candidats."
      />
    </>
  );
}
