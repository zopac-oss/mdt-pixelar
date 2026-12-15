import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import { formatDateTime } from "@/lib/data";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Input, Select, Textarea } from "@/components/form";
import { cn } from "@/lib/cn";
import { convokeCandidate, decideCandidate, scoreCandidate, stampCandidate } from "../../actions";
import { getCandidate, getPaSession, paSettings } from "../../data";
import { candidateStatus, scoreOf } from "../../model";
import { StatusTone } from "../../StatusTone";

export const metadata: Metadata = { title: "Candidat" };

export default async function CandidatePage({ params }: PageProps<"/police/academy/candidats/[id]">) {
  const { id } = await params;
  const [c, settings] = await Promise.all([getCandidate(id), paSettings()]);
  if (!c) notFound();
  const session = await getPaSession(c.sessionId);
  const score = scoreOf(c, settings);
  const locked = !!c.decision;

  return (
    <>
      <PageHeader
        back={session ? { href: `/police/academy/sessions/${session.id}`, label: session.name } : { href: "/police/academy/candidats", label: "Candidatures" }}
        title={`${c.firstName} ${c.lastName}`}
        description={
          <>
            Discord <span className="ident text-text">{c.discord}</span>
            {c.age && ` · ${c.age} ans`} · candidature reçue le {formatDateTime(c.createdAt)} par {c.createdBy}
          </>
        }
        actions={<StatusTone status={candidateStatus(c)} />}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <Panel title="Réponses au formulaire" action={<span className="label-mono">Lecture seule</span>}>
            <dl className="divide-y divide-line">
              {c.answers.map((a) => (
                <div key={a.q} className="px-5 py-3.5">
                  <dt className="text-[12.5px] font-medium text-text-3">{a.q}</dt>
                  <dd className="mt-1 text-[13.5px] whitespace-pre-line">{a.a || <span className="text-text-3">Sans réponse</span>}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel
            title="Notation"
            action={
              <span className="flex items-center gap-2">
                <span className="ident text-[15px] font-semibold">{score.pct} %</span>
                <Badge tone={score.verdict === "Admissible" ? "ok" : score.verdict === "Non admissible" ? "danger" : "neutral"}>{score.verdict}</Badge>
              </span>
            }
          >
            <ActionForm action={scoreCandidate.bind(null, c.id)} submit="Enregistrer les notes" className="p-5">
              <p className="mb-4 text-[12.5px] text-text-3">
                Seuil de réussite : <span className="ident text-text">{settings.threshold} %</span>. Un critère éliminatoire noté sous la moitié élimine le candidat.
              </p>
              <div className="space-y-3">
                {settings.criteria.map((k, i) => {
                  const s = c.scores[k.name];
                  const failed = score.failed.includes(k.name);
                  return (
                    <div key={k.name} className={cn("grid items-start gap-3 rounded-md border p-3 sm:grid-cols-[1fr_110px_1.4fr]", failed ? "border-danger/50 bg-danger-soft" : "border-line bg-raised")}>
                      <div>
                        <p className="text-[13.5px] font-medium">{k.name}</p>
                        <p className="text-[12px] text-text-3">
                          sur {k.max}
                          {k.eliminatory && <span className="ml-2 text-warn">Critère éliminatoire</span>}
                        </p>
                        {s && <p className="mt-1 text-[11.5px] text-text-3">{s.by} · {formatDateTime(s.at)}</p>}
                      </div>
                      <Input label="Note" name={`s${i}`} type="number" min={0} max={k.max} defaultValue={s?.score} disabled={locked} />
                      <Input label="Commentaire" name={`c${i}`} defaultValue={s?.comment} disabled={locked} />
                    </div>
                  );
                })}
              </div>
            </ActionForm>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Suivi">
            <div className="space-y-2 p-5">
              {(
                [
                  ["contacted", "Contacté", c.contacted],
                  ["interview", "Entretien fait", c.interview],
                ] as const
              ).map(([which, label, stamp]) => (
                <form key={which} action={stampCandidate}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="which" value={which} />
                  <button
                    type="submit"
                    disabled={locked}
                    className={cn("flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors duration-150 enabled:hover:bg-hover", stamp ? "border-ok/40 bg-ok-soft" : "border-line bg-raised")}
                  >
                    <span className={cn("grid size-5 place-items-center rounded-sm border", stamp ? "border-ok bg-ok text-bg" : "border-line-strong")}>
                      {stamp && <Check aria-hidden className="size-3.5" strokeWidth={3} />}
                    </span>
                    <span className="flex-1">
                      <span className="block text-[13.5px] font-medium">{label}</span>
                      {stamp && <span className="block text-[11.5px] text-text-3">{stamp.by} · {formatDateTime(stamp.at)}</span>}
                    </span>
                  </button>
                </form>
              ))}
            </div>
          </Panel>

          <Panel title="Convocation">
            {c.convocation && (
              <p className="border-b border-line px-5 py-3 text-[13px]">
                <span className="font-medium">{formatDateTime(c.convocation.date)}</span> · {c.convocation.place}
                <span className="block text-[11.5px] text-text-3">par {c.convocation.by}</span>
              </p>
            )}
            <ActionForm action={convokeCandidate.bind(null, c.id)} submit={c.convocation ? "Changer la convocation" : "Convoquer"} className="space-y-3 p-5">
              <Input label="Date et heure" name="date" type="datetime-local" required />
              <Input label="Lieu" name="place" required placeholder="Ex. Mission Row, salle de briefing" />
            </ActionForm>
          </Panel>

          <Panel title="Décision">
            {c.decision ? (
              <div className="p-5">
                <Badge tone={c.decision.kind === "Admis" ? "ok" : "danger"}>{c.decision.kind}</Badge>
                <p className="mt-3 text-[13.5px] whitespace-pre-line">{c.decision.reason}</p>
                <p className="mt-2 text-[11.5px] text-text-3">{c.decision.by} · {formatDateTime(c.decision.at)}</p>
                {c.decision.kind === "Admis" && (
                  <p className="mt-3 rounded-md bg-accent-soft px-3 py-2 text-[12.5px] text-text-2">
                    Prochaine étape : un gradé crée son compte Rookie dans Command Staff, puis il apparaît dans le suivi rookie.
                  </p>
                )}
              </div>
            ) : (
              <ActionForm action={decideCandidate.bind(null, c.id)} submit="Valider la décision" className="space-y-3 p-5">
                <Select label="Décision" name="kind" required options={["Admis", "Éliminé"]} />
                <Textarea label="Motif (transmis au candidat)" name="reason" required className="min-h-20" />
                <p className="text-[12px] text-text-3">« Admis » n&apos;est possible qu&apos;avec un verdict Admissible.</p>
              </ActionForm>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
