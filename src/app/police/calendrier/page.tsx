import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react";
import { directory, listReports, listSimple } from "@/lib/data";
import type { Hearing, TrainingEvent } from "@/lib/data/types";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { list } from "@/lib/store";
import { inDivision, isHighRank, nowIso, requireMe } from "@/lib/me";
import { parseWhen } from "@/lib/when";
import { TRAININGS } from "@/lib/unit";
import { DeleteTrainingButton, TrainingModal } from "./CalendarForms";
import { cn } from "@/lib/cn";
import type { PaSession } from "../academy/model";
import Loading from "../loading";
import { DeleteHearingButton, HearingModal } from "../justice/JusticeForms";

export const metadata: Metadata = { title: "Calendrier" };

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

type Kind = "Audience" | "Convocation" | "Convocation agent" | "Formation" | "Session PA";
type Ev = { id: string; date: string; time?: string; title: string; kind: Kind; place?: string; href?: string; note?: string; hearing?: Hearing; training?: TrainingEvent };
const TONE = { Audience: "accent", Convocation: "warn", "Convocation agent": "danger", Formation: "ok", "Session PA": "doj" } as const;
const DOT = { Audience: "bg-accent", Convocation: "bg-warn", "Convocation agent": "bg-danger", Formation: "bg-ok", "Session PA": "bg-doj" } as const;
const LEGEND: { kind: Kind; label: string }[] = [
  { kind: "Formation", label: "Formations" },
  { kind: "Session PA", label: "Sessions PA" },
  { kind: "Convocation agent", label: "Convocations d'agents" },
  { kind: "Audience", label: "Audiences" },
  { kind: "Convocation", label: "Convocations de citoyens" },
];

const pad = (n: number) => String(n).padStart(2, "0");
function shift(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}
/** Jours affichés : du lundi de la première semaine au dimanche de la dernière. */
function grid(month: string) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const start = new Date(first);
  start.setUTCDate(1 - ((first.getUTCDay() + 6) % 7));
  const last = new Date(Date.UTC(y, m, 0));
  const days: string[] = [];
  for (const d = start; d <= last || (d.getUTCDay() + 6) % 7 !== 0; d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
  return days;
}

export default function CalendarPage({ searchParams }: PageProps<"/police/calendrier">) {
  return (
    <Suspense fallback={<><PageHeader title="Calendrier" /><Loading /></>}>
      <Calendar searchParams={searchParams} />
    </Suspense>
  );
}

async function Calendar({ searchParams }: Pick<PageProps<"/police/calendrier">, "searchParams">) {
  const sp = await searchParams;
  const [me, hearings, summons, sessions, reports, dir, trainings, sanctions] = await Promise.all([
    requireMe(),
    list<Hearing>("hearing"),
    listSimple("summons"),
    list<PaSession>("pa-session"),
    listReports(),
    directory(),
    list<TrainingEvent>("training"),
    listSimple("sanction"),
  ]);
  // Après la lecture de la session : la page est rendue à la demande, l'heure peut être lue.
  const today = nowIso().slice(0, 10);
  const month = typeof sp.mois === "string" && /^\d{4}-\d{2}$/.test(sp.mois) ? sp.mois : today.slice(0, 7);
  const high = isHighRank(me);
  const canTrain = high || me.roles.includes("Supervisor team") || me.commands.length > 0;
  const pa = inDivision(me, "Police Academy") || high;
  // Convocations disciplinaires : l'agent concerné et les gradés seulement.
  const mineTag = `${me.matricule} |`;
  const year = Number(today.slice(0, 4));
  const canAdd = me.roles.includes("Juge") || me.roles.includes("Procureur") || isHighRank(me);
  const canDelete = (h: Hearing) => h.createdBy === me.username || me.roles.includes("Juge") || isHighRank(me);

  const events = ([
    ...hearings.map((h) => ({ id: h.id, date: h.at.slice(0, 10), time: h.at.slice(11, 16), title: h.title, kind: "Audience" as const, place: h.place, href: h.reportId ? `/police/registry/arrest-reports/${h.reportId}` : undefined, hearing: h })),
    ...summons.filter((s) => s.at && s.status !== "Annulée").map((s) => ({
      id: s.id,
      date: s.at!.slice(0, 10),
      time: s.at!.slice(11, 16) || undefined,
      title: `${s.citizen ? dir.citizenName(s.citizen) : "Convocation"} · ${s.reason ?? ""}`,
      kind: "Convocation" as const,
      place: s.place,
      href: `/police/registry/convocations/${s.id}`,
    })),
    ...(pa ? sessions.filter((s) => s.start).map((s) => ({ id: s.id, date: s.start.slice(0, 10), title: `Session PA · ${s.name}`, kind: "Session PA" as const, href: `/police/academy/sessions/${s.id}` })) : []),
    ...trainings.map((t) => ({ id: t.id, date: t.at.slice(0, 10), time: t.at.slice(11, 16), title: `Formation ${t.training}${t.trainer ? ` · ${dir.agentName(t.trainer)}` : ""}`, kind: "Formation" as const, place: t.place, note: t.note, training: t })),
    ...sanctions
      .filter((x) => x.status !== "Annulée" && (high || x.agent?.startsWith(mineTag)))
      .flatMap((x) => {
        const w = parseWhen(x.date, year);
        return w ? [{ id: x.id, date: w.date, time: w.time, title: `${x.type ?? "Convocation"} · ${x.agent ?? ""}`, kind: "Convocation agent" as const, place: x.place, href: high ? "/police/sanctions" : undefined, note: x.reason }] : [];
      }),
  ] as Ev[]).sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));

  const days = grid(month);
  const byDay = new Map<string, Ev[]>();
  for (const e of events) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);
  const inMonth = events.filter((e) => e.date.startsWith(month));
  const [y, m] = month.split("-").map(Number);
  const nav = "grid size-9 place-items-center rounded-md border border-line-strong text-text-2 transition-colors duration-150 hover:bg-hover hover:text-text";
  const openReports = reports.filter((r) => r.status === "Transmis DOJ").map((r) => ({ value: r.id, label: `${r.number} · ${r.title}` }));

  return (
    <>
      <PageHeader
        title="Calendrier"
        description="Formations, sessions PA, convocations et audiences."
        actions={
          canAdd || canTrain ? (
            <>
              {canTrain && <TrainingModal trainings={TRAININGS} trainers={dir.agents.filter((a) => a.status !== "Suspendu" && a.profile?.divisions.includes("Police Academy")).map((a) => ({ value: a.id, label: `${a.matricule} | ${a.firstName} ${a.lastName}` }))} />}
              {canAdd && <HearingModal reports={openReports} />}
            </>
          ) : undefined
        }
      />
      <ul aria-label="Légende" className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-text-2">
        {LEGEND.filter((l) => l.kind !== "Session PA" || pa).map((l) => (
          <li key={l.kind} className="flex items-center gap-1.5">
            <span aria-hidden className={cn("size-2 rounded-full", DOT[l.kind])} />
            {l.label}
          </li>
        ))}
      </ul>
      <div className="card">
        <div className="flex items-center justify-between gap-3 border-line px-4 py-3 md:border-b">
          <h2 className="text-[15px] font-semibold first-letter:uppercase">{MONTHS[m - 1]} {y}</h2>
          <div className="flex items-center gap-1.5">
            {month !== today.slice(0, 7) && (
              <Link href="/police/calendrier" className="h-9 rounded-md px-3 text-[13px] leading-9 text-text-2 hover:bg-hover hover:text-text">Aujourd&apos;hui</Link>
            )}
            <Link href={`/police/calendrier?mois=${shift(month, -1)}`} aria-label="Mois précédent" className={nav}><ChevronLeft aria-hidden className="size-4" /></Link>
            <Link href={`/police/calendrier?mois=${shift(month, 1)}`} aria-label="Mois suivant" className={nav}><ChevronRight aria-hidden className="size-4" /></Link>
          </div>
        </div>
        <div className="hidden md:block">
          <div className="grid grid-cols-7 border-b border-line">
            {DAYS.map((d) => <div key={d} className="px-2.5 py-2 text-[11.5px] font-semibold uppercase tracking-wide text-text-3">{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d, i) => {
              const evs = byDay.get(d) ?? [];
              const out = !d.startsWith(month);
              return (
                <div key={d} className={cn("min-h-[104px] border-line p-1.5", i % 7 !== 6 && "border-r", i < days.length - 7 && "border-b", out && "bg-bg/40")}>
                  <span className={cn("tabular mb-1 grid size-6 place-items-center rounded-full text-[12px]", d === today ? "bg-accent font-semibold text-white" : out ? "text-text-3" : "text-text-2")}>
                    {Number(d.slice(8))}
                  </span>
                  <div className="space-y-1">
                    {evs.slice(0, 3).map((e) => (
                      <Link key={e.kind + e.id} href={e.href ?? "#detail"} title={`${e.kind} · ${e.title}`} className="flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[11.5px] hover:bg-hover">
                        <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", DOT[e.kind])} />
                        {e.time && <span className="tabular text-text-3">{e.time}</span>}
                        <span className="truncate">{e.title}</span>
                      </Link>
                    ))}
                    {evs.length > 3 && <a href="#detail" className="block px-1.5 text-[11.5px] text-text-3 hover:text-text">+{evs.length - 3} autres</a>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <section id="detail" className="mt-6 scroll-mt-24">
        <h2 className="mb-3 text-[15px] font-semibold">Ce mois-ci</h2>
        {inMonth.length ? (
          <ul className="card divide-y divide-line">
            {inMonth.map((e) => (
              <li key={e.kind + e.id} className="flex items-center gap-3 px-4 py-3">
                <div className="tabular w-12 shrink-0 text-center">
                  <span className="block text-[18px] leading-tight font-semibold">{Number(e.date.slice(8))}</span>
                  <span className="block text-[11px] text-text-3 uppercase">{DAYS[(new Date(e.date + "T12:00:00Z").getUTCDay() + 6) % 7]}</span>
                </div>
                <div className="min-w-0 flex-1">
                  {e.href ? (
                    <Link href={e.href} className="block truncate text-[13.5px] font-medium hover:text-accent-ink">{e.title}</Link>
                  ) : (
                    <span className="block truncate text-[13.5px] font-medium">{e.title}</span>
                  )}
                  <span className="flex flex-wrap items-center gap-x-3 text-[12.5px] text-text-3">
                    {e.time && <span className="inline-flex items-center gap-1"><Clock aria-hidden className="size-3.5" />{e.time}</span>}
                    {e.place && <span className="inline-flex items-center gap-1"><MapPin aria-hidden className="size-3.5" />{e.place}</span>}
                    {(e.hearing?.note ?? e.note) && <span className="truncate">{e.hearing?.note ?? e.note}</span>}
                  </span>
                </div>
                <Badge tone={TONE[e.kind]} className="shrink-0">{e.kind}</Badge>
                {e.hearing && canDelete(e.hearing) && <DeleteHearingButton id={e.hearing.id} />}
                {e.training && (e.training.createdBy === me.username || high) && <DeleteTrainingButton id={e.training.id} />}
              </li>
            ))}
          </ul>
        ) : (
          <div className="card"><Empty>Rien de prévu ce mois-ci.</Empty></div>
        )}
      </section>
    </>
  );
}
