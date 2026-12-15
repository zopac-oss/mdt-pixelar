import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Check, X } from "lucide-react";
import {
  directory,
  fullName,
  formatDateTime,
  formatMoney,
  getCharge,
  getIncident,
  getReport,
  needsJudgement,
  qualification,
  REPORT_STEPS,
  sentence,
  type ArrestReport,
} from "@/lib/data";
import { getMe } from "@/lib/me";
import { canReview, isHighRank, withRole } from "@/lib/me";
import {
  assignDoj,
  closeReport,
  deleteReport,
  validateReport,
} from "../actions";
import { JudgeForm, RefuseForm } from "./ReviewForms";
import { FileText, History, Pencil, Printer, Trash2 } from "lucide-react";
import {
  Avatar,
  Badge,
  CategoryBadge,
  Panel,
  StatusBadge,
  BackLink,
} from "@/components/ui";
import Loading from "../../../loading";
import { cn } from "@/lib/cn";

export async function generateMetadata({
  params,
}: PageProps<"/police/registry/arrest-reports/[id]">) {
  const { id } = await params;
  const r = await getReport(id);
  return { title: r ? r.number : "Rapport introuvable" };
}

export default function ReportPage({
  params,
  searchParams,
}: PageProps<"/police/registry/arrest-reports/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <ReportView params={params} searchParams={searchParams} />
    </Suspense>
  );
}

/** Frise des statuts (suggestion « parcours du rapport »). */
function Timeline({ report }: { report: ArrestReport }) {
  const doj = needsJudgement(report);
  const steps = REPORT_STEPS.filter(
    (s) => doj || (s !== "Transmis DOJ" && s !== "Jugé"),
  );
  const refused = report.status === "Refusé";
  // Un rapport refusé s'arrête à l'étape « Validé », marquée comme refusée.
  const reached = refused
    ? steps.indexOf("Validé")
    : steps.indexOf(report.status as (typeof steps)[number]);

  return (
    <ol aria-label="Parcours du rapport" className="flex items-start">
      {steps.map((s, i) => {
        const done = i < reached || (i === reached && s === "Clôturé");
        const current = i === reached && !done;
        const isRefusal = refused && i === reached;
        const label = isRefusal ? "Refusé" : s;
        return (
          <li
            key={s}
            className="flex flex-1 flex-col last:flex-none"
            aria-current={current ? "step" : undefined}
          >
            <div className="flex w-full items-center">
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border text-[12px] font-semibold",
                  isRefusal && "border-danger bg-danger text-on-accent",
                  !isRefusal &&
                    done &&
                    "border-accent bg-accent text-on-accent",
                  !isRefusal &&
                    current &&
                    "border-accent bg-accent-soft text-accent-ink ring-4 ring-accent-soft",
                  !isRefusal &&
                    !done &&
                    !current &&
                    "border-line-strong text-text-3",
                )}
              >
                {isRefusal ? (
                  <X aria-hidden className="size-3.5" />
                ) : done ? (
                  <Check aria-hidden className="size-3.5" />
                ) : (
                  i + 1
                )}
              </span>
              {i < steps.length - 1 && (
                <span
                  className={cn(
                    "h-px flex-1",
                    i < reached ? "bg-accent" : "bg-line-strong",
                  )}
                />
              )}
            </div>
            <span
              className={cn(
                "mt-2 self-start text-[12.5px] whitespace-nowrap",
                isRefusal
                  ? "font-medium text-danger"
                  : current
                    ? "font-medium text-text"
                    : done
                      ? "text-text-2"
                      : "text-text-3",
              )}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Titre de section numéroté. */
function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="tabular grid size-6 place-items-center rounded-full bg-raised text-[12px] font-semibold text-text-2">
        {n}
      </span>
      {children}
    </span>
  );
}

async function ReportView({
  params,
  searchParams,
}: Pick<
  PageProps<"/police/registry/arrest-reports/[id]">,
  "params" | "searchParams"
>) {
  const { id } = await params;
  const view =
    (await searchParams).vue === "historique" ? "historique" : "rapport";
  const [r, dir, me] = await Promise.all([getReport(id), directory(), getMe()]);
  if (!r) notFound();
  const incident = r.incidentId ? await getIncident(r.incidentId) : null;

  const s = sentence(r);
  const author = dir.agent(r.authorId);
  const q = qualification(r);
  const editable =
    canReview(me) ||
    ((r.status === "Brouillon" || r.status === "Refusé") &&
      r.authorId === me?.username);
  const deletable =
    ((r.status === "Brouillon" || r.status === "Refusé") &&
      r.authorId === me?.username) ||
    isHighRank(me);
  const reviewer = canReview(me);
  const history = [...(r.history ?? [])].reverse();
  const base = `/police/registry/arrest-reports/${r.id}`;

  return (
    <>
      <BackLink href="/police/registry/arrest-reports">
        Rapports d&apos;arrestation
      </BackLink>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[12.5px] text-text-3">{r.number}</p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-[-0.015em] text-balance">
            {r.title}
          </h1>
          <p className="mt-1 text-[13.5px] text-text-2">
            Rédigé par {dir.agentName(author?.id ?? r.authorId)} le{" "}
            {formatDateTime(r.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={r.status} />
          {view === "rapport" && (
            <>
              <Link
                href={`/police/registry/arrest-reports/${r.id}/imprimer`}
                className="btn btn-ghost"
              >
                <Printer aria-hidden className="size-4" />
                Imprimer
              </Link>
              {editable && (
                <Link
                  href={`/police/registry/arrest-reports/${r.id}/modifier`}
                  className="btn btn-primary"
                >
                  <Pencil aria-hidden className="size-4" />
                  {r.status === "Refusé" ? "Corriger et renvoyer" : "Modifier"}
                </Link>
              )}
              {deletable && (
                <form action={deleteReport}>
                  <input type="hidden" name="id" value={r.id} />
                  <button type="submit" className="btn btn-ghost text-danger">
                    <Trash2 aria-hidden className="size-4" />
                    Supprimer
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </header>

      <nav
        aria-label="Vues du rapport"
        className="mb-5 flex w-fit gap-1 rounded-full border border-line bg-panel p-1"
      >
        {(
          [
            ["rapport", "Rapport", FileText, base],
            ["historique", "Historique", History, `${base}?vue=historique`],
          ] as const
        ).map(([key, label, Icon, href]) => (
          <Link
            key={key}
            href={href}
            replace
            scroll={false}
            aria-current={view === key ? "page" : undefined}
            className={cn(
              "flex h-8 items-center gap-2 rounded-full px-3.5 text-[13px] transition-colors duration-150",
              view === key
                ? "bg-raised font-medium text-text shadow-[inset_0_0_0_1px_var(--line-strong)]"
                : "text-text-2 hover:text-text",
            )}
          >
            <Icon aria-hidden className="size-3.5" />
            {label}
            {key === "historique" && history.length > 0 && (
              <span className="tabular text-[11.5px] text-text-3">
                {history.length}
              </span>
            )}
          </Link>
        ))}
      </nav>

      {view === "historique" && (
        <section aria-label="Historique du rapport" className="card px-6 py-5">
          <div className="mb-5">
            <Timeline report={r} />
          </div>
          {history.length ? (
            <ol className="relative ml-2 border-l border-line-strong">
              {history.map((h, i) => (
                <li key={i} className="relative pb-5 pl-6 last:pb-0">
                  <span
                    aria-hidden
                    className={cn(
                      "absolute top-1.5 -left-[5px] size-[9px] rounded-full ring-4 ring-panel",
                      h.action.startsWith("Refus")
                        ? "bg-danger"
                        : h.action.startsWith("Validé") ||
                            h.action.startsWith("Jugé") ||
                            h.action.startsWith("Clôtur")
                          ? "bg-ok"
                          : i === 0
                            ? "bg-accent"
                            : "bg-line-strong",
                    )}
                  />
                  <p className="text-[14px] font-medium">{h.action}</p>
                  <p className="text-[12.5px] text-text-3">
                    {dir.agentName(h.by)} · {formatDateTime(h.at)}
                  </p>
                  {h.note && (
                    <p className="mt-1.5 rounded-md bg-raised px-3 py-2 text-[13.5px] text-text-2">
                      {h.note}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-[13.5px] text-text-3">
              Aucune action enregistrée.
            </p>
          )}
        </section>
      )}

      {view === "rapport" && (
        <>
          <div className="mb-5 card px-6 pt-5 pb-4">
            <Timeline report={r} />
            {r.refusalReason && (
              <p className="mt-4 rounded-md bg-danger-soft px-3 py-2 text-[13.5px]">
                <span className="font-medium text-danger">
                  Motif du refus :{" "}
                </span>
                {r.refusalReason}
              </p>
            )}
            {r.judgement && (
              <p className="mt-4 rounded-md bg-doj-soft px-3 py-2 text-[13.5px]">
                <span className="font-medium">Jugement : </span>
                {formatMoney(r.judgement.fine)} et {r.judgement.minutes} min
                {r.judgement.note ? ` · ${r.judgement.note}` : ""}
              </p>
            )}
            {needsJudgement(r) && !r.refusalReason && !r.judgement && (
              <p className="mt-4 text-[13px] text-text-2">
                <Badge tone="doj" className="mr-2">
                  DOJ
                </Badge>
                Ce rapport contient un {q.toLowerCase()} : il est envoyé au DOJ
                à la validation.
              </p>
            )}
          </div>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-5">
              <Panel title={<Step n={1}>Intervention</Step>}>
                <dl className="divide-y divide-line text-[13.5px]">
                  <div className="flex flex-wrap justify-between gap-2 px-5 py-3">
                    <dt className="text-text-3">Incident actif lié</dt>
                    <dd>
                      {incident ? (
                        <Link
                          href={`/police/incidents/${incident.id}`}
                          className="text-accent hover:underline"
                        >
                          {incident.title} · {incident.location}
                        </Link>
                      ) : (
                        <span className="text-text-3">Aucun</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 px-5 py-3">
                    <dt className="text-text-3">Rédigé par</dt>
                    <dd>{dir.agentName(author?.id ?? r.authorId)}</dd>
                  </div>
                </dl>
              </Panel>

              <div className="grid gap-5 lg:grid-cols-2">
                <Panel title={<Step n={2}>Individus</Step>}>
                  <ul className="divide-y divide-line">
                    {r.citizenIds.map((cid) => {
                      const c = dir.citizen(cid);
                      if (!c) return null;
                      return (
                        <li key={cid}>
                          <Link
                            href={`/police/citizens/${cid}`}
                            className="row-link flex items-center gap-3 px-5 py-3"
                          >
                            <Avatar name={fullName(c)} size={32} />
                            <span className="text-[13.5px] font-medium">
                              {fullName(c)}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </Panel>
                <Panel title={<Step n={3}>Agents présents</Step>}>
                  <ul className="divide-y divide-line">
                    {r.agentIds.map((aid) => {
                      const a = dir.agent(aid);
                      if (!a) return null;
                      return (
                        <li
                          key={aid}
                          className="flex flex-wrap items-center justify-between gap-x-3 px-5 py-3 text-[13.5px]"
                        >
                          <span>
                            {a.matricule} | {fullName(a)}
                          </span>
                          <span className="text-[12.5px] text-text-3">
                            {a.grade}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </Panel>
              </div>

              <Panel
                title={<Step n={4}>Chefs d&apos;inculpation</Step>}
                action={<CategoryBadge category={q} />}
              >
                <table className="w-full text-left text-[13.5px]">
                  <thead>
                    <tr className="border-b border-line text-[12.5px] text-text-3">
                      <th scope="col" className="py-2.5 pl-5 font-medium">
                        Chef
                      </th>
                      <th scope="col" className="py-2.5 font-medium">
                        Catégorie
                      </th>
                      <th scope="col" className="py-2.5 text-right font-medium">
                        Amende
                      </th>
                      <th
                        scope="col"
                        className="py-2.5 pr-5 text-right font-medium"
                      >
                        Peine
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {r.charges.map((c) => {
                      const ch = getCharge(c.code);
                      if (!ch) return null;
                      return (
                        <tr key={c.code}>
                          <td className="py-3 pl-5">
                            {c.count > 1 && (
                              <span className="text-text-3">{c.count} × </span>
                            )}
                            {ch.label}
                          </td>
                          <td className="py-3">
                            <CategoryBadge category={ch.category} />
                          </td>
                          <td className="tabular py-3 text-right text-text-2">
                            {formatMoney(ch.fine * c.count)}
                          </td>
                          <td className="tabular py-3 pr-5 text-right text-text-2">
                            {ch.minutes * c.count} min
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-line-strong font-semibold">
                      <td className="py-3 pl-5" colSpan={2}>
                        {r.judgement ? "Peine retenue par le DOJ" : "Total"}
                      </td>
                      <td className="tabular py-3 text-right">
                        {formatMoney(s.fine)}
                      </td>
                      <td className="tabular py-3 pr-5 text-right">
                        {s.minutes} min
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </Panel>

              <Panel title={<Step n={5}>Rapport</Step>}>
                <p className="px-5 py-4 text-[13.5px] leading-relaxed break-words whitespace-pre-line text-text-2">
                  {r.facts?.trim() || (
                    <span className="text-text-3">Pas encore rédigé.</span>
                  )}
                </p>
              </Panel>

              <Panel title={<Step n={6}>Objets saisis</Step>}>
                <div className="divide-y divide-line">
                  <div className="px-5 py-4">
                    <p className="mb-2 text-[13px] font-medium text-text-2">
                      Armes {r.weapons?.length ? `(${r.weapons.length})` : ""}
                    </p>
                    {r.weapons?.length ? (
                      <ul className="space-y-1.5 text-[13.5px]">
                        {r.weapons.map((w, i) => (
                          <li
                            key={i}
                            className="flex flex-wrap items-center gap-x-4 gap-y-1"
                          >
                            <span className="tabular font-semibold text-accent">
                              {i + 1}.
                            </span>
                            <span className="flex-1">{w.type}</span>
                            <span className="font-mono text-[12.5px] text-text-3">
                              {w.serial ? `N° ${w.serial}` : "Sans n° de série"}
                            </span>
                            <Badge tone={w.used ? "danger" : "neutral"}>
                              {w.used ? "Utilisée" : "Non utilisée"}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[13.5px] text-text-3">
                        Aucune arme saisie.
                      </p>
                    )}
                  </div>
                  <div className="px-5 py-4">
                    <p className="mb-2 text-[13px] font-medium text-text-2">
                      Autres objets
                    </p>
                    {r.seized?.length ? (
                      <ul className="space-y-1.5 text-[13.5px]">
                        {r.seized.map((z, i) => (
                          <li key={i} className="flex justify-between gap-3">
                            {z.item}
                            <span className="text-text-3">{z.qty}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[13.5px] text-text-3">
                        Aucun objet saisi.
                      </p>
                    )}
                  </div>
                </div>
              </Panel>
            </div>

            <div className="space-y-5 xl:sticky xl:top-[calc(var(--topbar-h)+24px)]">
              <section className="card px-5 py-4">
                <p className="text-[12.5px] text-text-3">
                  Amende{r.judgement ? " fixée par le DOJ" : ""}
                </p>
                <p className="tabular mt-0.5 text-[34px] leading-tight font-semibold tracking-[-0.02em]">
                  {s.fine.toLocaleString("fr-FR")} $
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-[13.5px]">
                  <span className="tabular font-medium">{s.minutes} min</span>
                  <CategoryBadge category={q} />
                </div>
              </section>
              {r.status === "Soumis" && reviewer && (
                <Panel title="Vérification procédure">
                  <div className="space-y-4 p-5">
                    <form action={validateReport}>
                      <input type="hidden" name="id" value={r.id} />
                      <button
                        type="submit"
                        className="btn btn-primary h-10 w-full justify-center"
                      >
                        {needsJudgement(r)
                          ? "Valider et transmettre au DOJ"
                          : "Valider le rapport"}
                      </button>
                    </form>
                    <div className="border-t border-line pt-4">
                      <RefuseForm id={r.id} />
                    </div>
                  </div>
                </Panel>
              )}
              {r.status === "Transmis DOJ" && isHighRank(me) && (
                <Panel title="Jugement">
                  <div className="p-5">
                    <JudgeForm id={r.id} fine={s.fine} minutes={s.minutes} />
                  </div>
                </Panel>
              )}
              {r.status === "Jugé" && reviewer && (
                <Panel title="Clôture">
                  <form action={closeReport} className="p-5">
                    <input type="hidden" name="id" value={r.id} />
                    <p className="mb-3 text-[13.5px] text-text-2">
                      La peine a été effectuée ? Clôturez le rapport.
                    </p>
                    <button
                      type="submit"
                      className="btn btn-primary h-10 w-full justify-center"
                    >
                      Clôturer le rapport
                    </button>
                  </form>
                </Panel>
              )}
              {needsJudgement(r) && r.status !== "Brouillon" && (
                <Panel title="Affectation DOJ">
                  <form action={assignDoj} className="space-y-3 p-5">
                    <input type="hidden" name="id" value={r.id} />
                    {(
                      [
                        ["prosecutor", "Procureur", r.doj?.prosecutor],
                        ["judge", "Juge", r.doj?.judge],
                        ["lawyer", "Avocat", r.doj?.lawyer],
                      ] as const
                    ).map(([name, role, value]) => {
                      const people = withRole(dir.agents, role);
                      const edit = reviewer || isHighRank(me);
                      return edit ? (
                        <label key={name} className="block space-y-1.5">
                          <span className="block text-[13px] font-medium text-text-2">
                            {role}
                          </span>
                          <select
                            name={name}
                            defaultValue={value ?? ""}
                            className="h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent"
                          >
                            <option value="">
                              {people.length
                                ? "Non choisi"
                                : "Aucun agent avec ce rôle"}
                            </option>
                            {people.map((a) => (
                              <option key={a.id} value={a.id}>
                                {fullName(a)}
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : (
                        <p
                          key={name}
                          className="flex justify-between text-[13.5px]"
                        >
                          <span className="text-text-3">{role}</span>
                          <span>
                            {value
                              ? fullName(
                                  dir.agent(value) ?? {
                                    firstName: "Agent",
                                    lastName: "supprimé",
                                  },
                                )
                              : "Non choisi"}
                          </span>
                        </p>
                      );
                    })}
                    {(reviewer || isHighRank(me)) && (
                      <button
                        type="submit"
                        className="btn btn-ghost h-10 w-full justify-center"
                      >
                        Enregistrer
                      </button>
                    )}
                  </form>
                </Panel>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
