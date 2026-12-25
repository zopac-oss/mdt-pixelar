import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { directory, fullName } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { get } from "@/lib/store";
import { Badge, BackLink, Empty } from "@/components/ui";
import { cn } from "@/lib/cn";
import { ZoomArea } from "@/components/ImageZoom";
import { RowDelete } from "@/app/police/registry/RowDelete";
import { canReviewPole, metroAccess } from "../../access";
import { platoon, K9_SPECIALTIES } from "../../poles/platoons";
import { DogCard, dogReports } from "../../poles/DogCard";
import { DogBehaviorForm, DogCertForm, DogForm, VetForm } from "../../poles/PoleForms";
import { listMetroReports, listVet } from "../../rapports/data";
import { deleteDog, deleteVet, removeDogEntry } from "../../rapports/actions";
import { ConfirmAction } from "@/components/ConfirmAction";
import { BEHAVIOR_LEVELS, DOG_CERTS, DOG_STATUS, STATUS_TONE, VET_FITNESS, VET_KINDS, reportType, shownDate, type MetroDog } from "../../rapports/types";

export const metadata: Metadata = { title: "Fiche cynophile" };

const TABS = [
  { key: "medical", label: "Médical et vétérinaire" },
  { key: "vaccins", label: "Vaccinations" },
  { key: "certifications", label: "Certifications" },
  { key: "affectations", label: "Affectations" },
  { key: "interventions", label: "Interventions" },
  { key: "comportement", label: "Suivi comportemental" },
] as const;

const ymd = (d: string | undefined) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "—");
const FIT_TONE = { Apte: "ok", "Apte avec restrictions": "warn", Inapte: "danger" } as const;
const BEHAVIOR_TONE = { Positif: "ok", Neutre: "neutral", "À surveiller": "warn", Problème: "danger" } as const;

export default async function DogPage({ params, searchParams }: PageProps<"/police/enquete/chiens/[id]">) {
  const [{ id }, sp, me] = await Promise.all([params, searchParams, requireMe()]);
  const dog = await get<MetroDog>("metro-dog", id);
  if (!dog) notFound();
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "medical";
  const p = platoon("k9")!;
  const [dir, reports, allVisits, review] = await Promise.all([directory(), listMetroReports(), listVet(), canReviewPole(me, await metroAccess(me), "k9")]);
  const visits = allVisits.filter((v) => v.dogId === dog.id);
  const vaccines = visits.filter((v) => v.kind === "Vaccination");
  const { missions, trainings } = dogReports(dog, reports);
  const handlers = dir.agents.filter((x) => x.status !== "Suspendu" && x.profile?.roles.includes(p.role)).map((x) => ({ id: x.id, name: `${x.matricule} | ${fullName(x)}` }));
  const assignments = [...(dog.assignments ?? [{ handlerId: dog.handlerId, at: dog.createdAt, by: dog.createdBy }])].reverse();
  const today = new Date().toISOString().slice(0, 10);
  const count: Record<string, number> = { medical: visits.length, vaccins: vaccines.length, certifications: dog.certifications?.length ?? 0, affectations: assignments.length, interventions: missions.length + trainings.length, comportement: dog.behavior?.length ?? 0 };
  const vetForm = <VetForm dogs={[{ id: dog.id, name: dog.name }]} kinds={VET_KINDS} fitness={VET_FITNESS} dog={dog.id} />;

  return (
    <>
      <BackLink href="/police/enquete/poles/k9?tab=chiens">Retour aux chiens</BackLink>
      <ZoomArea>
      <div className="grid items-start gap-4 lg:grid-cols-[400px_minmax(0,1fr)]">
        <DogCard dog={dog} handler={dir.agentName(dog.handlerId)} visits={allVisits} reports={reports} actions={review ? <><DogForm dog={dog} handlers={handlers} specialties={K9_SPECIALTIES} statuses={DOG_STATUS} /><ConfirmAction danger action={deleteDog.bind(null, dog.id, true)} ask={`Supprimer la fiche de ${dog.name} et ses visites ? Une copie reste dans le journal.`} className="btn btn-danger h-8 text-[12.5px]">Supprimer</ConfirmAction></> : undefined} />
        <section className="card min-w-0">
          <h2 className="px-4 pt-3.5 text-[15px] font-semibold">Dossier individuel du chien</h2>
          <nav aria-label="Parties du dossier" className="mt-1 flex flex-wrap border-b border-line px-2">
            {TABS.map((t) => (
              <Link key={t.key} href={`?tab=${t.key}`} aria-current={tab === t.key ? "page" : undefined} className={cn("-mb-px flex items-center gap-1.5 border-b-2 px-2.5 py-2.5 text-[13px] text-text-2 hover:text-text", tab === t.key ? "border-accent font-medium text-text" : "border-transparent")}>
                {t.label}
                <span className="tabular rounded bg-raised px-1.5 text-[11px] text-text-3">{count[t.key]}</span>
              </Link>
            ))}
          </nav>
          <div className="p-4">
            {(tab === "medical" || tab === "vaccins") && (
              <>
                <div className="mb-3 flex items-center gap-3">
                  <p className="flex-1 text-[13px] text-text-2">{tab === "medical" ? "Toutes les visites chez le vétérinaire." : "Visites de type « Vaccination »."}</p>
                  {vetForm}
                </div>
                {(tab === "medical" ? visits : vaccines).length ? (
                  <ul className="divide-y divide-line rounded-[var(--radius)] border border-line">
                    {(tab === "medical" ? visits : vaccines).map((v) => (
                      <li key={v.id} className="flex flex-wrap items-start gap-x-3 gap-y-1.5 px-3 py-2.5 text-[13.5px]">
                        <span className="tabular w-24 shrink-0 text-text-2">{ymd(v.date)}</span>
                        <div className="min-w-[min(100%,12rem)] flex-1">
                          <p className="font-medium">{v.kind}{v.vet && <span className="font-normal text-text-3"> · {v.vet}</span>}</p>
                          {v.notes && <p className="mt-0.5 text-[12.5px] whitespace-pre-line text-text-2">{v.notes}</p>}
                          <p className="mt-0.5 text-[12px] text-text-3">Noté par {dir.agentName(v.by)}{v.next && <> · prochain rendez-vous le <span className={v.next < today ? "text-danger" : undefined}>{ymd(v.next)}</span></>}</p>
                        </div>
                        <Badge tone={FIT_TONE[v.fitness]}>{v.fitness}</Badge>
                        {review && <RowDelete action={deleteVet.bind(null, v.id)} label="cette visite" />}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty>{tab === "medical" ? "Aucune visite enregistrée." : "Aucune vaccination enregistrée."}</Empty>
                )}
              </>
            )}

            {tab === "certifications" && (
              <>
                <div className="mb-3 flex items-center gap-3">
                  <p className="flex-1 text-[13px] text-text-2">Certifications obtenues et leur validité.</p>
                  {review && <DogCertForm dog={dog.id} certs={DOG_CERTS} />}
                </div>
                {dog.certifications?.length ? (
                  <ul className="divide-y divide-line rounded-[var(--radius)] border border-line">
                    {dog.certifications.map((c) => {
                      const expired = !!c.expires && c.expires < today;
                      return (
                        <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2.5 text-[13.5px]">
                          <div className="min-w-[min(100%,12rem)] flex-1">
                            <p className="font-medium">{c.label}</p>
                            <p className="text-[12px] text-text-3">Obtenue le {ymd(c.date)}{c.expires && ` · valable jusqu'au ${ymd(c.expires)}`} · {dir.agentName(c.by)}</p>
                          </div>
                          <Badge tone={expired ? "danger" : "ok"}>{expired ? "Expirée" : "Valide"}</Badge>
                          {review && <RowDelete action={removeDogEntry.bind(null, dog.id, "certifications", c.id)} label="cette certification" />}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <Empty>Aucune certification.</Empty>
                )}
              </>
            )}

            {tab === "affectations" && (
              <>
                <p className="mb-3 text-[13px] text-text-2">Maîtres-chiens successifs, du plus récent au plus ancien. Changez-le avec « Modifier » sur la fiche.</p>
                <ul className="divide-y divide-line rounded-[var(--radius)] border border-line">
                  {assignments.map((x, i) => (
                    <li key={x.at + i} className="flex items-center gap-3 px-3 py-2.5 text-[13.5px]">
                      <span className="tabular w-24 shrink-0 text-text-2">{ymd(x.at)}</span>
                      <span className="min-w-0 flex-1 truncate font-medium">{x.handlerId ? dir.agentName(x.handlerId) : "Sans maître-chien"}</span>
                      {i === 0 && <Badge tone="ok">Actuel</Badge>}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {tab === "interventions" && (
              <>
                <div className="mb-3 flex items-center gap-3">
                  <p className="flex-1 text-[13px] text-text-2">Rapports K9 où {dog.name} est indiqué : {missions.length} intervention{missions.length > 1 ? "s" : ""}, {trainings.length} entraînement{trainings.length > 1 ? "s" : ""}.</p>
                  <Link href="/police/enquete/rapports/nouveau?pole=k9" className="btn btn-primary h-9">Nouveau rapport</Link>
                </div>
                {missions.length + trainings.length ? (
                  <ul className="divide-y divide-line rounded-[var(--radius)] border border-line">
                    {[...missions, ...trainings].sort((a, b) => b.date.localeCompare(a.date)).map((r) => (
                      <li key={r.id}>
                        <Link href={`/police/enquete/rapports/${r.id}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-hover">
                          <span className="tabular w-24 shrink-0 text-[13px] text-text-3">{r.number}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-medium">{r.title}</span>
                            <span className="block truncate text-[12px] text-text-3">{reportType(r.type)?.label} · {shownDate(r.date)}{r.fields.marquage && ` · marquage ${r.fields.marquage.toLowerCase()}`}</span>
                          </span>
                          <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty>Aucun rapport pour ce chien.</Empty>
                )}
              </>
            )}

            {tab === "comportement" && (
              <>
                <div className="mb-3 flex items-center gap-3">
                  <p className="flex-1 text-[13px] text-text-2">Observations sur le caractère et l&apos;attitude du chien.</p>
                  <DogBehaviorForm dog={dog.id} levels={BEHAVIOR_LEVELS} />
                </div>
                {dog.behavior?.length ? (
                  <ul className="divide-y divide-line rounded-[var(--radius)] border border-line">
                    {dog.behavior.map((b) => (
                      <li key={b.id} className="flex flex-wrap items-start gap-x-3 gap-y-1.5 px-3 py-2.5 text-[13.5px]">
                        <span className="tabular w-24 shrink-0 text-text-2">{ymd(b.date)}</span>
                        <div className="min-w-[min(100%,12rem)] flex-1">
                          <p className="whitespace-pre-line">{b.text}</p>
                          <p className="mt-0.5 text-[12px] text-text-3">{dir.agentName(b.by)}</p>
                        </div>
                        <Badge tone={BEHAVIOR_TONE[b.level]}>{b.level}</Badge>
                        {review && <RowDelete action={removeDogEntry.bind(null, dog.id, "behavior", b.id)} label="cette observation" />}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty>Aucune observation.</Empty>
                )}
              </>
            )}
          </div>
        </section>
      </div>
      </ZoomArea>
    </>
  );
}
