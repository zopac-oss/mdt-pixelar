import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ChevronDown, UserRound } from "lucide-react";
import { formatDateTime, getCitizen } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Input, Textarea } from "@/components/form";
import { cn } from "@/lib/cn";
import {
  commentCandidate,
  convokeCandidate,
  decideCandidate,
  editAnswers,
  markTest,
  scoreCandidate,
  setCandidateGroup,
  stampCandidate,
} from "../../actions";
import { getCandidate, getPaSession, listQuestions, templateOf } from "../../data";
import { GROUPS, candidateStatus, scoreOf } from "../../model";
import { GroupDot, StatusTone, YesNo } from "../../StatusTone";
import { AutoSubmitSelect } from "../../AutoSubmit";

export const metadata: Metadata = { title: "Candidat P.A" };

/** Bloc repliable, comme une section de dossier. */
function Section({ title, aside, open, children }: { title: string; aside?: ReactNode; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group rounded-[var(--radius-lg)] border border-line bg-panel">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
        <h2 className="flex-1 text-[14.5px] font-semibold">{title}</h2>
        {aside}
        <ChevronDown aria-hidden className="size-4 text-text-3 transition-transform duration-150 group-open:rotate-180" />
      </summary>
      <div className="border-t border-line">{children}</div>
    </details>
  );
}

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-md border border-line bg-raised px-3 py-2.5">
      <p className="text-[11.5px] font-medium text-text-3 uppercase">{label}</p>
      <div className="mt-1 text-[13.5px] font-medium">{children}</div>
    </div>
  );
}

export default async function CandidatePage({ params }: PageProps<"/police/academy/candidats/[id]">) {
  const { id } = await params;
  const c = await getCandidate(id);
  if (!c) notFound();
  const session = await getPaSession(c.sessionId);
  if (!session) notFound();
  const [template, questions, citizen] = await Promise.all([templateOf(session), listQuestions(), c.citizenId ? getCitizen(c.citizenId) : undefined]);
  const testIds = session.testQuestions ?? [];
  const testQs = testIds.map((q) => questions.find((x) => x.id === q)).filter((q) => !!q);
  const score = scoreOf(c, template, testIds);
  const locked = !!c.decision;
  const status = candidateStatus(c);

  const stamp = (which: "contacted" | "interview", on: boolean) => (
    <form action={stampCandidate} className="inline">
      <input type="hidden" name="id" value={c.id} />
      <input type="hidden" name="which" value={which} />
      <button type="submit" disabled={locked} title={on ? "Cliquer pour annuler" : "Cliquer pour valider"} className="rounded-md transition-opacity duration-150 enabled:hover:opacity-80">
        <YesNo on={on} />
      </button>
    </form>
  );

  return (
    <>
      <PageHeader back={{ href: `/police/academy/sessions/${session.id}`, label: session.name }} title="Dossier de candidature" />

      <section className="mb-5 flex flex-wrap gap-5 rounded-[var(--radius-lg)] border border-line bg-panel p-5">
        <div className="grid size-32 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-raised">
          {citizen?.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={citizen.photo} alt={`Photo de ${c.firstName} ${c.lastName}`} className="size-full object-cover" />
          ) : (
            <UserRound aria-hidden className="size-10 text-text-3" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h2 className="text-[20px] font-semibold">{c.firstName} {c.lastName}</h2>
            {citizen && (
              <Link href={`/police/citizens/${citizen.id}`} className="text-[12.5px] text-accent-ink hover:underline">
                Fiche citoyen
              </Link>
            )}
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
            <Tile label="Téléphone">{citizen?.phone ?? "—"}</Tile>
            <Tile label="Discord"><span className="ident">{c.discord}</span></Tile>
            <Tile label="Statut"><StatusTone status={status} /></Tile>
            <Tile label="Contacté">{stamp("contacted", !!c.contacted)}</Tile>
            <Tile label="Entretien fait">{stamp("interview", !!c.interview)}</Tile>
            <Tile label="Groupe">
              <form action={setCandidateGroup} className="flex items-center gap-2">
                <input type="hidden" name="id" value={c.id} />
                <GroupDot group={c.group} />
                <AutoSubmitSelect label="Groupe" name="group" value={c.group} options={GROUPS} placeholder="Aucun" />
              </form>
            </Tile>
          </div>
          <p className="mt-3 text-[12px] text-text-3">
            Candidature ajoutée le {formatDateTime(c.createdAt)} par {c.createdBy}
            {c.contacted && ` · contacté par ${c.contacted.by}`}
            {c.interview && ` · entretien par ${c.interview.by}`}
          </p>
        </div>
      </section>

      <div className="space-y-4">
        <Section title="Réponses au formulaire" aside={c.answersEdited && <span className="text-[12px] text-text-3">Modifiées par {c.answersEdited.by}</span>}>
          <dl className="divide-y divide-line">
            {c.answers.map((a) => (
              <div key={a.q} className="border-l-2 border-accent/50 px-5 py-3.5">
                <dt className="text-[12px] font-semibold text-accent-ink uppercase">{a.q}</dt>
                <dd className="mt-1 text-[13.5px] whitespace-pre-line">{a.a || <span className="text-text-3">Sans réponse</span>}</dd>
              </div>
            ))}
          </dl>
          {!locked && (
            <details className="border-t border-line">
              <summary className="cursor-pointer list-none px-5 py-3 text-[13px] font-medium text-accent-ink [&::-webkit-details-marker]:hidden">Modifier les réponses</summary>
              <ActionForm action={editAnswers.bind(null, c.id)} submit="Enregistrer les réponses" className="space-y-3 px-5 pb-5">
                {c.answers.map((a, i) => (
                  <Textarea key={a.q} label={a.q} name={`a${i}`} defaultValue={a.a} className="min-h-16" />
                ))}
              </ActionForm>
            </details>
          )}
        </Section>

        <Section title="Notation" aside={<span className="text-[12px] text-text-3">{template.name} · seuil {template.threshold} %</span>}>
          <ActionForm action={scoreCandidate.bind(null, c.id)} submit="Enregistrer les notes" className="p-5">
            <div className="space-y-2">
              {template.criteria.map((k, i) => {
                const s = c.scores[k.name];
                const failed = score.failed.includes(k.name);
                return (
                  <div key={k.name} className={cn("grid items-center gap-3 rounded-md border p-3 md:grid-cols-[minmax(0,1fr)_130px_minmax(0,1.2fr)]", failed ? "border-danger/50 bg-danger-soft" : "border-line bg-raised")}>
                    <div>
                      <p className="text-[13.5px] font-medium">{k.name}</p>
                      {k.eliminatory && <Badge tone="danger" className="mt-1">Critère éliminatoire</Badge>}
                      {s && <p className="mt-1 text-[11.5px] text-text-3">{s.by} · {formatDateTime(s.at)}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        aria-label={`Note ${k.name}`}
                        name={`s${i}`}
                        type="number"
                        min={0}
                        max={k.max}
                        defaultValue={s?.score}
                        disabled={locked}
                        className="h-10 w-20 rounded-md border border-line bg-panel px-3 text-center text-[14px] outline-none focus:border-accent disabled:opacity-60"
                      />
                      <span className="ident text-[13px] text-text-3">/ {k.max}</span>
                    </div>
                    <input
                      aria-label={`Commentaire ${k.name}`}
                      name={`c${i}`}
                      defaultValue={s?.comment}
                      disabled={locked}
                      placeholder="Commentaire"
                      className="h-10 w-full rounded-md border border-line bg-panel px-3 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent disabled:opacity-60"
                    />
                  </div>
                );
              })}
            </div>
          </ActionForm>
        </Section>

        <Section title="Test final" aside={testQs.length > 0 && <span className="ident text-[12px] text-text-3">{testQs.filter((q) => c.test?.[q.id]?.ok).length}/{testQs.length}</span>}>
          {testQs.length ? (
            <ActionForm action={markTest.bind(null, c.id)} submit="Enregistrer le test" className="p-5">
              <ul className="space-y-2">
                {testQs.map((q) => {
                  const t = c.test?.[q.id];
                  return (
                    <li key={q.id} className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-raised p-3">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px]">{q.text}</span>
                        {q.answer && <span className="block text-[12px] text-text-3">Réponse attendue : {q.answer}</span>}
                      </span>
                      <fieldset disabled={locked} className="flex gap-1">
                        <legend className="sr-only">{q.text}</legend>
                        {(
                          [
                            ["ok", "Bonne", "has-[:checked]:border-ok has-[:checked]:bg-ok-soft has-[:checked]:text-ok"],
                            ["ko", "Fausse", "has-[:checked]:border-danger has-[:checked]:bg-danger-soft has-[:checked]:text-danger"],
                          ] as const
                        ).map(([v, label, on]) => (
                          <label key={v} className={cn("flex h-8 cursor-pointer items-center rounded-md border border-line px-3 text-[13px] text-text-2", on)}>
                            <input type="radio" name={`t-${q.id}`} value={v} defaultChecked={t ? t.ok === (v === "ok") : false} className="sr-only" />
                            {label}
                          </label>
                        ))}
                      </fieldset>
                    </li>
                  );
                })}
              </ul>
            </ActionForm>
          ) : (
            <p className="px-5 py-4 text-[13px] text-text-3">Aucun questionnaire final pour cette session. Il se choisit dans l&apos;onglet « Questionnaire final » de la session.</p>
          )}
        </Section>

        <section className="flex items-center justify-between rounded-[var(--radius-lg)] border border-accent/60 bg-accent-soft px-5 py-5">
          <div>
            <p className="text-[13px] font-semibold tracking-wide text-text-2 uppercase">Score final</p>
            <p className="mt-1 text-[12.5px] text-text-3">
              {score.got} / {score.max} points ·{" "}
              <span className={score.verdict === "Admissible" ? "text-ok" : score.verdict === "Non admissible" ? "text-danger" : ""}>{score.verdict}</span>
              {score.failed.length > 0 && ` · éliminé sur : ${score.failed.join(", ")}`}
            </p>
          </div>
          <p className="ident text-[28px] font-semibold text-accent-ink">{score.pct.toFixed(2)} %</p>
        </section>

        <Section title="Convocation" aside={c.convocation && <span className="text-[12px] text-text-3">{formatDateTime(c.convocation.date)} · {c.convocation.place}</span>}>
          <ActionForm action={convokeCandidate.bind(null, c.id)} submit={c.convocation ? "Changer la convocation" : "Convoquer"} className="grid gap-3 p-5 sm:grid-cols-2">
            <Input label="Date et heure" name="date" type="datetime-local" required />
            <Input label="Lieu" name="place" required placeholder="Ex. Mission Row, salle de briefing" />
          </ActionForm>
        </Section>

        <Section title="Commentaire global" aside={c.comment && <span className="text-[12px] text-text-3">{c.comment.by}</span>}>
          <ActionForm action={commentCandidate.bind(null, c.id)} submit="Enregistrer le commentaire" className="p-5">
            <Textarea label="Commentaire des formateurs" name="comment" defaultValue={c.comment?.text} className="min-h-20" />
          </ActionForm>
        </Section>

        {c.decision ? (
          <section className={cn("rounded-[var(--radius-lg)] border p-5", c.decision.kind === "Admis" ? "border-ok/50 bg-ok-soft" : "border-danger/50 bg-danger-soft")}>
            <p className="font-semibold">{c.decision.kind === "Admis" ? "P.A validée" : "Candidat éliminé"}</p>
            <p className="mt-2 text-[13.5px] whitespace-pre-line">{c.decision.reason}</p>
            <p className="mt-2 text-[12px] text-text-3">{c.decision.by} · {formatDateTime(c.decision.at)}</p>
            {c.decision.kind === "Admis" && (
              <p className="mt-3 text-[12.5px] text-text-2">Prochaine étape : un gradé crée son compte Rookie dans Gestion des agents, puis il apparaît dans le suivi rookie.</p>
            )}
          </section>
        ) : (
          <section className="rounded-[var(--radius-lg)] border border-line bg-panel p-5">
            <ActionForm
              action={decideCandidate.bind(null, c.id)}
              footer={
                <div className="grid gap-3 sm:grid-cols-2">
                  <button type="submit" name="kind" value="Admis" className="btn btn-primary h-10 justify-center">P.A Validé</button>
                  <button type="submit" name="kind" value="Éliminé" className="btn btn-danger h-10 justify-center">Éliminer</button>
                </div>
              }
            >
              <Textarea label="Motif de la décision (transmis au candidat)" name="reason" required className="min-h-20" />
              <p className="mt-2 text-[12px] text-text-3">« P.A Validé » n&apos;est possible qu&apos;avec un score final Admissible.</p>
            </ActionForm>
          </section>
        )}
      </div>
    </>
  );
}
