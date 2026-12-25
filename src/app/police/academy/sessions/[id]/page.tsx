import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { formatDate, listCitizens } from "@/lib/data";
import { Badge, PageHeader, Panel, Empty } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { ActionForm } from "@/components/ActionForm";
import { Input, Select, Textarea } from "@/components/form";
import { cn } from "@/lib/cn";
import { addCandidate, setSessionStatus, setSessionTemplate, setSessionTest } from "../../actions";
import { getPaSession, listCandidates, listQuestions, listTemplates, templateOf } from "../../data";
import { GROUPS, SESSION_STEPS, candidateStatus, scoreOf, sessionName } from "../../model";
import { GroupDot, StatusTone, YesNo } from "../../StatusTone";
import { CitizenPicker } from "./CitizenPicker";
import { Trash2 } from "lucide-react";
import { commands, requireMe } from "@/lib/me";
import { ConfirmAction } from "@/components/ConfirmAction";
import { deleteDivisionItem } from "@/lib/division-actions";

export const metadata: Metadata = { title: "Session P.A" };

const TABS = [
  { key: "candidatures", label: "Candidatures" },
  { key: "criteres", label: "Critères d'évaluation" },
  { key: "questionnaire", label: "Questionnaire final" },
] as const;

export default async function SessionPage({ params, searchParams }: PageProps<"/police/academy/sessions/[id]">) {
  const { id } = await params;
  const asked = (await searchParams).tab;
  const tab = TABS.find((t) => t.key === asked)?.key ?? "candidatures";
  const session = await getPaSession(id);
  if (!session) notFound();
  const [all, template, templates, questions, citizens] = await Promise.all([
    listCandidates(),
    templateOf(session),
    listTemplates(),
    listQuestions(),
    listCitizens(),
  ]);
  const candidates = all.filter((c) => c.sessionId === id);
  const me = await requireMe();
  const canDelete = commands(me, "Police Academy");
  const testIds = session.testQuestions ?? [];
  const taken = new Set(candidates.map((c) => c.citizenId));

  return (
    <>
      <PageHeader
        back={{ href: "/police/academy", label: "Sessions" }}
        title={`Session du ${sessionName(session)}`}
        description={`PA ${session.type.toLowerCase()} · depuis le ${formatDate(session.start)}${session.end ? ` · fin prévue le ${formatDate(session.end)}` : ""} · formateurs : ${session.trainers.join(", ") || "aucun"}`}
        actions={
          <>
          {canDelete && (
            <ConfirmAction danger label="Supprimer la session" action={deleteDivisionItem.bind(null, "pa-session", session.id, false)} ask={`Supprimer la session du ${sessionName(session)} ? Une copie reste dans le journal.`}>
              <Trash2 aria-hidden className="size-4" />
            </ConfirmAction>
          )}
          <form action={setSessionStatus} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="id" value={session.id} />
            <label className="sr-only" htmlFor="status">Statut de la session</label>
            <select key={session.status} id="status" name="status" defaultValue={session.status} className="h-9 rounded-md border border-line bg-raised px-3 text-[13px] outline-none focus:border-accent">
              {SESSION_STEPS.map((s) => <option key={s}>{s}</option>)}
            </select>
            <button type="submit" className="btn btn-ghost h-9">Changer le statut</button>
          </form>
          </>
        }
      />

      <nav aria-label="Onglets de la session" className="mb-5 flex flex-wrap gap-x-1 border-b border-line">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/police/academy/sessions/${id}${t.key === "candidatures" ? "" : `?tab=${t.key}`}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2.5 text-[13.5px] transition-colors duration-150",
              tab === t.key ? "border-accent font-medium text-text" : "border-transparent text-text-2 hover:text-text",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "candidatures" && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <DataTable
            searchPlaceholder="Rechercher un candidat"
            filters={["À contacter", "Contacté", "Entretien fait", "En cours de notation", "P.A validé", "Éliminé"]}
            columns={[{ label: "Groupe" }, { label: "Prénom" }, { label: "Nom" }, { label: "Statut" }, { label: "Note", align: "right" }, { label: "Contacté" }, { label: "Entretien" }]}
            rows={candidates.map((c) => {
              const s = scoreOf(c, template, testIds);
              const st = candidateStatus(c);
              return {
                id: c.id,
                href: `/police/academy/candidats/${c.id}`,
                filter: st,
                search: `${c.firstName} ${c.lastName} ${c.discord} ${c.group ?? ""}`,
                cells: [
                  <GroupDot key="g" group={c.group} />,
                  <span key="p" className="font-medium">{c.firstName}</span>,
                  <span key="n" className="font-medium">{c.lastName}</span>,
                  <StatusTone key="t" status={st} />,
                  <span key="s" className="ident">{st === "À contacter" || st === "Contacté" || st === "Entretien fait" ? "—" : `${s.pct} %`}</span>,
                  <YesNo key="c" on={!!c.contacted} />,
                  <YesNo key="e" on={!!c.interview} />,
                ],
              };
            })}
            empty="Aucun candidat dans cette session."
          />

          <Panel title="Ajouter un candidat">
            <ActionForm action={addCandidate.bind(null, session.id)} submit="Ajouter à la session" reset className="space-y-4 p-5">
              <CitizenPicker
                citizens={citizens
                  .filter((c) => !taken.has(c.id))
                  .map((c) => ({ id: c.id, name: `${c.firstName} ${c.lastName}`, phone: c.phone, birth: formatDate(c.birthDate), photo: !!c.photo }))}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Pseudo Discord" name="discord" required />
                <Select label="Groupe" name="group" allowEmpty placeholder="Aucun" options={[...GROUPS]} />
              </div>
              {questions
                .filter((q) => q.kind === "Formulaire")
                .map((q) => (
                  <Textarea key={q.id} label={q.text} name={`q-${q.id}`} className="min-h-16" />
                ))}
            </ActionForm>
            {session.status !== "Candidatures ouvertes" && (
              <p className="border-t border-line px-5 py-3 text-[12.5px] text-text-3">
                <Badge tone="warn">À noter</Badge> Les candidatures sont fermées pour cette session.
              </p>
            )}
          </Panel>
        </div>
      )}

      {tab === "criteres" && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Panel title={`Grille : ${template.name}`} action={<span className="text-[12.5px] text-text-3">Seuil de réussite {template.threshold} %</span>}>
            <div className="@container/stack"><table className="@max-[520px]/stack:stacked w-full text-[13.5px]">
              <thead className="text-left text-[12px] text-text-3">
                <tr className="border-b border-line">
                  <th className="px-5 py-2.5 font-medium">N°</th>
                  <th className="py-2.5 font-medium">Critère</th>
                  <th className="py-2.5 font-medium">Éliminatoire</th>
                  <th className="px-5 py-2.5 text-right font-medium">Note max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {template.criteria.map((k, i) => (
                  <tr key={k.name}>
                    <td data-label="N°" className="ident px-5 py-3 text-text-3">{i + 1}</td>
                    <td className="py-3 font-medium">{k.name}</td>
                    <td data-label="Éliminatoire" className="py-3">{k.eliminatory ? <Badge tone="danger">Critère éliminatoire</Badge> : <span className="text-text-3">Non</span>}</td>
                    <td data-label="Note max" className="ident px-5 py-3 text-right">{k.max}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </Panel>
          <Panel title="Changer de grille">
            <ActionForm action={setSessionTemplate.bind(null, session.id)} submit="Enregistrer" className="space-y-3 p-5">
              <Select label="Template de critères" name="templateId" required defaultValue={template.id} options={templates.map((t) => ({ value: t.id, label: t.name }))} />
              <p className="text-[12px] text-text-3">Impossible une fois des candidats notés. Les templates se gèrent dans « Template critères ».</p>
            </ActionForm>
          </Panel>
        </div>
      )}

      {tab === "questionnaire" && (
        <Panel title="Questions du test final" action={<span className="text-[12.5px] text-text-3">1 point par bonne réponse</span>}>
          {questions.some((q) => q.kind === "Test final") ? (
            <ActionForm action={setSessionTest.bind(null, session.id)} submit="Enregistrer le questionnaire" className="p-5">
              <ul className="space-y-2">
                {questions
                  .filter((q) => q.kind === "Test final")
                  .map((q) => (
                    <li key={q.id}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-md border border-line bg-raised px-3 py-2.5 has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
                        <input type="checkbox" name="q" value={q.id} defaultChecked={testIds.includes(q.id)} className="mt-0.5 accent-[var(--accent)]" />
                        <span>
                          <span className="block text-[13.5px]">{q.text}</span>
                          {q.answer && <span className="block text-[12px] text-text-3">Réponse attendue : {q.answer}</span>}
                        </span>
                      </label>
                    </li>
                  ))}
              </ul>
            </ActionForm>
          ) : (
            <Empty>La banque ne contient aucune question de test final. Ajoutez-en dans « Banque à questions ».</Empty>
          )}
        </Panel>
      )}
    </>
  );
}
