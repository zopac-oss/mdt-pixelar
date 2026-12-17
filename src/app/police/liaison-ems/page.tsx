import type { Metadata } from "next";
import { directory, formatDateTime, listSimple } from "@/lib/data";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { CitizenLink } from "../registry/_cells";
import { citizenOptions } from "../registry/options";
import { Composer } from "./Composer";
import { DeleteMessage } from "./DeleteMessage";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";

export const metadata: Metadata = { title: "Liaison EMS" };

export default async function EmsLiaisonPage() {
  const [rows, dir, me] = await Promise.all([listSimple("ems-message"), directory(), requireMe()]);
  const canDeleteAll = await can(me, "/police/liaison-ems", "admin", isHighRank(me));
  const myName = `${me.matricule} | ${me.firstName} ${me.lastName}`;
  const messages = [...rows].reverse(); // le plus ancien en haut, comme une discussion
  return (
    <>
      <PageHeader title="Liaison EMS" description="Canal partagé avec les EMS : demandes d'audition, transferts, état des patients." />
      <section aria-label="Messages" className="flex flex-col card">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <span className="label-mono">Messages opérationnels</span>
          <Badge tone="accent"><span className="ident">{rows.length}</span> message{rows.length > 1 ? "s" : ""}</Badge>
        </div>
        {messages.length ? (
          <ol className="max-h-[56vh] space-y-px overflow-y-auto py-2">
            {messages.map((m) => (
              <li key={m.id} className="px-5 py-2.5">
                <div className="flex flex-wrap items-center gap-x-2.5 text-[12.5px]">
                  <span className="font-semibold text-text">{m.createdBy}</span>
                  <span className="label-mono text-[10.5px] text-accent-ink">LSPD</span>
                  <span className="ident text-text-3">{formatDateTime(m.createdAt)}</span>
                  {m.citizen && (
                    <span className="text-text-3">
                      · Patient : <CitizenLink id={m.citizen} name={dir.citizenName(m.citizen)} />
                    </span>
                  )}
                  {(canDeleteAll || m.createdBy === myName) && <DeleteMessage id={m.id} />}
                </div>
                <p className="mt-1 text-[13.5px] whitespace-pre-line">{m.message}</p>
              </li>
            ))}
          </ol>
        ) : (
          <Empty>Aucun message. Le canal est vide.</Empty>
        )}
        <Composer citizens={citizenOptions(dir)} />
      </section>
    </>
  );
}
