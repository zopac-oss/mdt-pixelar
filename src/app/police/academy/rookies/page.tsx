import Link from "next/link";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import { formatDateTime, listAgents, listReports } from "@/lib/data";
import { commands, inDivision, isHighRank, requireMe } from "@/lib/me";
import { UserPlus } from "lucide-react";
import { Modal } from "@/components/Modal";
import { AccountForm } from "@/app/police/comptes/AccountForm";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Select, Textarea } from "@/components/form";
import { cn } from "@/lib/cn";
import { addRookieNote, promoteRookie, setRookieFile, toggleRookieCheck } from "../actions";
import { listPaSessions, listRookieFiles, paSettings } from "../data";
import { RookieList } from "./RookieList";
import { sessionName } from "../model";
import { EvalSheets } from "./EvalSheets";
import type { RookieEval } from "./eval";
import { list } from "@/lib/store";

export const metadata: Metadata = { title: "Suivi rookie" };
const VALID = ["Validé", "Transmis DOJ Division", "Jugé", "Clôturé"];

function Tile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-line bg-raised px-3 py-2.5">
      <p className="text-[11.5px] font-medium text-text-3 uppercase">{label}</p>
      <div className="mt-1 text-[13.5px] font-medium">{children}</div>
    </div>
  );
}

export default async function RookiesPage({ searchParams }: PageProps<"/police/academy/rookies">) {
  const sp = await searchParams;
  const [me, agents, files, settings, reports, sessions] = await Promise.all([requireMe(), listAgents(), listRookieFiles(), paSettings(), listReports(), listPaSessions()]);
  const allEvals = (await list<RookieEval>("rookie-eval")).sort((a, b) => b.at.localeCompare(a.at));
  const rookies = agents.filter((a) => a.grade === "Rookie");
  const byId = new Map(files.map((f) => [f.id, f]));
  const total = settings.rookieChecks.length;
  const selectedId = typeof sp.id === "string" ? sp.id : rookies[0]?.id;
  const agent = rookies.find((a) => a.id === selectedId);
  const file = agent ? (byId.get(agent.id) ?? { id: agent.id, checks: {}, notes: [] }) : undefined;
  const tab = sp.tab === "notes" ? "notes" : sp.tab === "fiches" ? "fiches" : "criteres";
  const evals = agent ? allEvals.filter((e) => e.rookieId === agent.id) : [];

  return (
    <>
      <PageHeader
        title="Suivi rookie"
        description={`${rookies.length} rookie${rookies.length > 1 ? "s" : ""} en formation. Chaque critère validé garde le nom du formateur et la date.`}
        actions={
          (inDivision(me, "Police Academy") || isHighRank(me)) && (
            <Modal
              title="Nouveau compte rookie"
              subtitle="Le compte est créé au grade Rookie. Il choisira son mot de passe à sa première connexion."
              trigger={
                <>
                  <UserPlus aria-hidden className="size-4" />
                  Nouveau compte rookie
                </>
              }
            >
              <AccountForm grades={["Rookie"]} bare />
            </Modal>
          )
        }
      />
      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <RookieList
          current={agent?.id}
          sessions={sessions.map((s) => ({ id: s.id, name: `${sessionName(s)} · PA ${s.type.toLowerCase()}` }))}
          items={rookies.map((a) => {
            const f = byId.get(a.id);
            const done = settings.rookieChecks.filter((k) => f?.checks[k]).length;
            return { id: a.id, name: `${a.matricule} | ${a.firstName} ${a.lastName}`, sessionId: f?.sessionId, done, total, ready: done === total };
          })}
        />

        {agent && file ? (
          (() => {
            const done = settings.rookieChecks.filter((k) => file.checks[k]).length;
            const pct = Math.round((done / total) * 100);
            const session = sessions.find((s) => s.id === file.sessionId);
            const ftos = agents.filter((a) => a.grade !== "Rookie" && a.profile?.divisions.includes("Police Academy"));
            const validReports = reports.filter((r) => r.authorId === agent.id && VALID.includes(r.status)).length;
            const canPromote = commands(me, "Police Academy") || isHighRank(me);
            const base = `/police/academy/rookies?id=${encodeURIComponent(agent.id)}`;
            return (
              <div className="min-w-0 space-y-5">
                <section className="card">
                  <div className="border-b border-line px-5 py-4">
                    <h2 className="text-[18px] font-semibold">{agent.firstName} {agent.lastName}</h2>
                    <p className="text-[12.5px] text-text-3">
                      {agent.matricule} · {agent.service} · {validReports} rapport{validReports > 1 ? "s" : ""} d&apos;arrestation validé{validReports > 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="grid gap-2 p-5 sm:grid-cols-2 xl:grid-cols-4">
                    <Tile label="Référent">{file.referent ?? <span className="text-text-3">Aucun</span>}</Tile>
                    <Tile label="Session">{session?.name ?? <span className="text-text-3">Non renseignée</span>}</Tile>
                    <Tile label="Statut">{done === total ? <span className="text-ok">Prêt pour Officer I</span> : <span className="text-warn">En formation</span>}</Tile>
                    <Tile label="Progression"><span className="ident">{pct} %</span></Tile>
                  </div>
                  <nav aria-label="Onglets du suivi" className="flex gap-1 overflow-x-auto border-t border-line px-3">
                    {[
                      { key: "criteres", label: `Critères (${done}/${total})`, href: base },
                      { key: "fiches", label: `Fiches d'évaluation (${evals.length})`, href: `${base}&tab=fiches` },
                      { key: "notes", label: `Notes (${file.notes.length})`, href: `${base}&tab=notes` },
                    ].map((t) => (
                      <Link key={t.key} href={t.href} aria-current={tab === t.key ? "page" : undefined} className={cn("-mt-px shrink-0 border-t-2 px-3 py-2.5 text-[13.5px] whitespace-nowrap", tab === t.key ? "border-accent font-medium" : "border-transparent text-text-2 hover:text-text")}>
                        {t.label}
                      </Link>
                    ))}
                  </nav>
                </section>

                {tab === "fiches" ? (
                  <EvalSheets rookieId={agent.id} evals={evals} canWrite={inDivision(me, "Police Academy") || isHighRank(me)} canDelete={commands(me, "Police Academy")} />
                ) : tab === "criteres" ? (
                  <Panel title="Progression globale" action={<span className="ident text-[13px] text-accent-ink">{done}/{total} ({pct} %)</span>}>
                    <div className="h-1.5 bg-raised"><div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${pct}%` }} /></div>
                    <table className="w-full text-[13.5px]">
                      <thead className="text-left text-[12px] text-text-3">
                        <tr className="border-b border-line">
                          <th className="py-2.5 pr-3 pl-5 font-medium">Statut</th>
                          <th className="py-2.5 pr-3 font-medium max-sm:hidden">N°</th>
                          <th className="py-2.5 font-medium">Critère</th>
                          <th className="hidden py-2.5 font-medium md:table-cell">Validé par</th>
                          <th className="px-5 py-2.5 text-right font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {settings.rookieChecks.map((k, i) => {
                          const s = file.checks[k];
                          return (
                            <tr key={k} className={s ? "bg-ok-soft/40" : undefined}>
                              <td className="py-2.5 pr-3 pl-5"><Badge tone={s ? "ok" : "warn"}>{s ? "Validé" : "Non validé"}</Badge></td>
                              <td className="ident py-2.5 pr-3 text-text-3 max-sm:hidden">{i + 1}</td>
                              <td className="py-2.5 font-medium [overflow-wrap:anywhere]">{k}</td>
                              <td className="hidden py-2.5 text-[12px] text-text-3 md:table-cell">{s ? `${s.by} · ${formatDateTime(s.at)}` : "—"}</td>
                              <td className="px-5 py-2.5 text-right">
                                <form action={toggleRookieCheck}>
                                  <input type="hidden" name="id" value={agent.id} />
                                  <input type="hidden" name="check" value={k} />
                                  <button type="submit" aria-label={s ? `Retirer la validation : ${k}` : `Valider : ${k}`} className={cn("ml-auto grid size-5 place-items-center rounded-sm border transition-colors", s ? "border-accent bg-accent text-white" : "border-line-strong hover:border-accent")}>
                                    {s && <Check aria-hidden className="size-3.5" strokeWidth={3} />}
                                  </button>
                                </form>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </Panel>
                ) : (
                  <Panel title="Retours des formateurs">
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
                    <ActionForm action={addRookieNote.bind(null, agent.id)} submit="Ajouter le retour" reset className="border-t border-line p-5">
                      <Textarea label="Nouveau retour" name="note" required className="min-h-20" placeholder="Ce qui s'est bien passé, ce qu'il doit travailler." />
                    </ActionForm>
                  </Panel>
                )}

                <div className="grid gap-5 xl:grid-cols-2">
                  <Panel title="Référent et session">
                    <ActionForm action={setRookieFile.bind(null, agent.id)} submit="Enregistrer" className="grid gap-3 p-5 sm:grid-cols-2">
                      <Select label="Formateur référent" name="referent" allowEmpty placeholder="Aucun" defaultValue={file.referent ?? ""} options={ftos.map((a) => `${a.matricule} | ${a.firstName} ${a.lastName}`)} />
                      <Select label="Session" name="sessionId" allowEmpty placeholder="Non renseignée" defaultValue={file.sessionId ?? ""} options={sessions.map((s) => ({ value: s.id, label: `${sessionName(s)} · PA ${s.type.toLowerCase()}` }))} />
                    </ActionForm>
                  </Panel>
                  <Panel title="Passer Officer I">
                    <div className="p-5 text-[13px] text-text-2">
                      {done < total ? (
                        <p>Possible quand tous les critères sont validés. Il en reste {total - done}.</p>
                      ) : canPromote ? (
                        <ActionForm action={promoteRookie.bind(null, agent.id)} submit="Passer Officer I">
                          <p>Tous les critères sont validés. Le grade change et l&apos;étape s&apos;inscrit dans le parcours de sa fiche.</p>
                        </ActionForm>
                      ) : (
                        <p>Tous les critères sont validés. Le Commanding Officer de la Police Academy peut le passer Officer I.</p>
                      )}
                    </div>
                  </Panel>
                </div>
              </div>
            );
          })()
        ) : (
          <div className="card">
            <Empty>Aucun rookie. Les agents au grade Rookie apparaissent ici.</Empty>
          </div>
        )}
      </div>
    </>
  );
}
