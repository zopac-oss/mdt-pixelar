import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import { formatDateTime, listAgents, listReports } from "@/lib/data";
import { commands, isHighRank, requireMe } from "@/lib/me";
import { PageHeader, Panel, Empty } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Select, Textarea } from "@/components/form";
import { cn } from "@/lib/cn";
import { addRookieNote, promoteRookie, setReferent, toggleRookieCheck } from "../../actions";
import { getRookieFile, paSettings } from "../../data";

export const metadata: Metadata = { title: "Suivi rookie" };
const VALID = ["Validé", "Transmis DOJ", "Jugé", "Clôturé"];

export default async function RookiePage({ params }: PageProps<"/police/academy/rookies/[id]">) {
  const { id } = await params;
  const [me, agents, file, settings, reports] = await Promise.all([requireMe(), listAgents(), getRookieFile(id), paSettings(), listReports()]);
  const agent = agents.find((a) => a.id === id);
  if (!agent) notFound();
  const done = settings.rookieChecks.filter((k) => file.checks[k]).length;
  const pct = Math.round((done / settings.rookieChecks.length) * 100);
  const canPromote = commands(me, "Police Academy") || isHighRank(me);
  const ftos = agents.filter((a) => a.grade !== "Rookie" && a.profile?.divisions.includes("Police Academy"));
  const validReports = reports.filter((r) => r.authorId === id && VALID.includes(r.status)).length;

  return (
    <>
      <PageHeader
        back={{ href: "/police/academy/rookies", label: "Suivi rookie" }}
        title={<><span className="ident text-accent-ink">{agent.matricule}</span> {agent.firstName} {agent.lastName}</>}
        description={`${agent.grade} · ${agent.service} · ${validReports} rapport${validReports > 1 ? "s" : ""} d'arrestation validé${validReports > 1 ? "s" : ""}`}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel title="Étapes de formation" action={<span className="ident text-[13px]">{done}/{settings.rookieChecks.length} · {pct} %</span>}>
          <div className="h-1 bg-raised"><div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${pct}%` }} /></div>
          <ul className="divide-y divide-line">
            {settings.rookieChecks.map((k) => {
              const s = file.checks[k];
              return (
                <li key={k}>
                  <form action={toggleRookieCheck}>
                    <input type="hidden" name="id" value={id} />
                    <input type="hidden" name="check" value={k} />
                    <button type="submit" className="row-link flex w-full items-center gap-3 px-5 py-3 text-left">
                      <span className={cn("grid size-5 shrink-0 place-items-center rounded-sm border", s ? "border-ok bg-ok text-bg" : "border-line-strong")}>
                        {s && <Check aria-hidden className="size-3.5" strokeWidth={3} />}
                      </span>
                      <span className="flex-1 text-[13.5px] font-medium">{k}</span>
                      <span className="text-[12px] text-text-3">{s ? `Validé par ${s.by} · ${formatDateTime(s.at)}` : "À valider"}</span>
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        </Panel>

        <div className="space-y-5">
          <Panel title="Référent">
            <ActionForm action={setReferent.bind(null, id)} submit="Enregistrer" className="p-5">
              <Select label="Formateur référent" name="referent" allowEmpty placeholder="Aucun" defaultValue={file.referent ?? ""} options={ftos.map((a) => `${a.matricule} | ${a.firstName} ${a.lastName}`)} />
            </ActionForm>
          </Panel>

          <Panel title="Passer Officer I">
            <div className="p-5 text-[13px] text-text-2">
              {done < settings.rookieChecks.length ? (
                <p>Possible quand toutes les étapes sont validées. Il en reste {settings.rookieChecks.length - done}.</p>
              ) : canPromote ? (
                <ActionForm action={promoteRookie.bind(null, id)} submit="Passer Officer I">
                  <p>Toutes les étapes sont validées. Le grade change et l&apos;étape s&apos;inscrit dans le parcours de sa fiche.</p>
                </ActionForm>
              ) : (
                <p>Toutes les étapes sont validées. Le Commanding Officer de la Police Academy peut le passer Officer I.</p>
              )}
            </div>
          </Panel>
        </div>
      </div>

      <Panel title="Retours des formateurs" className="mt-5">
        {file.notes.length ? (
          <ol className="divide-y divide-line">
            {[...file.notes].reverse().map((n) => (
              <li key={n.at} className="px-5 py-3.5">
                <p className="text-[12px] text-text-3">{n.by} · {formatDateTime(n.at)}</p>
                <p className="mt-1 text-[13.5px] whitespace-pre-line">{n.text}</p>
              </li>
            ))}
          </ol>
        ) : (
          <Empty>Aucun retour pour l&apos;instant.</Empty>
        )}
        <ActionForm action={addRookieNote.bind(null, id)} submit="Ajouter le retour" reset className="border-t border-line p-5">
          <Textarea label="Nouveau retour" name="note" required className="min-h-20" placeholder="Ce qui s'est bien passé, ce qu'il doit travailler." />
        </ActionForm>
      </Panel>
    </>
  );
}
