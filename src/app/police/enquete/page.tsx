import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Users, CalendarDays, ChevronLeft, ChevronRight, Clock, FilePlus2, MapPin, Shirt, Car } from "lucide-react";
import { directory, fullName } from "@/lib/data";
import { requireMe, isHighRank } from "@/lib/me";
import { list } from "@/lib/store";
import { GRADES } from "@/lib/accounts";
import { Badge, Empty, Panel } from "@/components/ui";
import { ConfirmAction } from "@/components/ConfirmAction";
import { RowDelete } from "../registry/RowDelete";
import { cn } from "@/lib/cn";
import { MetroTitle } from "./MetroTitle";
import { canPlanFor, metroAccess, planScopes, seesScope, type MetroAccess } from "./access";
import { PLATOONS, platoon } from "./poles/platoons";
import { logView } from "./journal";
import { sanitizeHtml } from "@/lib/html";
import { ImageZoom, ZoomArea } from "@/components/ImageZoom";
import { PoleIcon } from "./PoleIcon";
import { listMetroReports } from "./rapports/data";
import { CopyButton } from "./dossiers/FileForms";
import { DocForm, EventForm, OutfitForm, VehicleForm } from "./accueil/Forms";
import { answerEvent, deleteDoc, deleteEvent, deleteMaterial } from "./accueil/actions";
import { ACCENT, ANSWERS, DOC_CATEGORIES, METRO_RANKS, type MetroDoc, type MetroEvent, type MetroOutfit, type MetroVehicle, type Scope } from "./accueil/types";

export const metadata: Metadata = { title: "Accueil de la Metropolitan Division" };

const TABS = [
  { key: "accueil", label: "Accueil" },
  { key: "calendrier", label: "Calendrier" },
  { key: "bibliotheque", label: "Bibliothèque" },
  { key: "materiel", label: "Matériel" },
] as const;

const colorOf = (s: Scope) => (s === "all" ? ACCENT : (platoon(s)?.color ?? ACCENT));
const scopeName = (s: Scope) => (s === "all" ? "Toute la Metro" : (platoon(s)?.name ?? s));
const scopeOptions = (a: MetroAccess) => planScopes(a).map((s) => ({ value: s, label: scopeName(s as Scope) }));
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const SHORT_MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const pad = (n: number) => String(n).padStart(2, "0");
const dayLabel = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;

function ScopeTag({ scope }: { scope: Scope }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-text-2">
      <span aria-hidden className="size-2 rounded-full" style={{ background: colorOf(scope) }} />
      {scopeName(scope)}
    </span>
  );
}

export default async function MetroHome({ searchParams }: PageProps<"/police/enquete">) {
  const [sp, me] = await Promise.all([searchParams, requireMe()]);
  const a = await metroAccess(me);
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "accueil";
  const scopes = scopeOptions(a);
  return (
    <>
      {tab === "accueil" ? <Hero a={a} me={me} /> : <MetroTitle title="Metropolitan Division" description="Calendrier, règlements intérieurs et matériel de la division" />}
      <nav aria-label="Parties de l'accueil" className="mb-4 flex flex-wrap items-center gap-x-1 border-b border-line">
        {TABS.map((t) => (
          <Link key={t.key} href={`?tab=${t.key}`} aria-current={tab === t.key ? "page" : undefined} className={cn("-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-[13.5px] text-text-2 hover:text-text", tab === t.key ? "border-accent font-medium text-text" : "border-transparent")}>
            {t.label}
          </Link>
        ))}
      </nav>
      {tab === "accueil" && <Overview a={a} me={me} />}
      {tab === "calendrier" && <Calendar a={a} me={me.username} month={String(sp.m ?? "")} selected={String(sp.e ?? "")} scopes={scopes} />}
      {tab === "bibliotheque" && <Library a={a} me={me} selected={String(sp.doc ?? "")} filter={String(sp.p ?? "")} scopes={scopes} />}
      {tab === "materiel" && <Material a={a} me={me} scopes={scopes} />}
    </>
  );
}

/* ---------- Accueil ---------- */

type MeT = Awaited<ReturnType<typeof requireMe>>;

/** Bandeau d'accueil : bienvenue, Platoons de l'agent avec son grade, raccourcis. */
function Hero({ a, me }: { a: MetroAccess; me: MeT }) {
  const mine = PLATOONS.filter((p) => a.poles[p.slug].tier);
  const role = a.co ? "Commanding Officer" : a.aco ? "Assistant Commanding Officer" : a.command ? "Command Staff" : null;
  return (
    <header className="mb-4 overflow-hidden rounded-[var(--radius-lg,16px)] border border-line bg-[linear-gradient(120deg,#13224a_0%,#0f1830_55%,#0b1328_100%)]">
      <div className="flex flex-wrap items-center gap-4 px-5 py-4">
        <PoleIcon slug="command" size={48} />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium tracking-[0.14em] text-text-3 uppercase">Metropolitan Division</p>
          <h1 className="text-[22px] font-semibold tracking-tight">Bonjour, {me.firstName} {me.lastName}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {role && <span className="rounded-full border border-[#d4ad3a66] bg-[#d4ad3a1f] px-2.5 py-0.5 text-[12px] font-medium text-[#d4ad3a]">{role}</span>}
            {mine.map((p) => (
              <span key={p.slug} className="rounded-full border px-2.5 py-0.5 text-[12px] font-medium" style={{ color: p.color, borderColor: `${p.color}66`, background: `${p.color}1a` }}>
                {p.name}{a.poles[p.slug].rank ? ` · ${a.poles[p.slug].rank}` : ""}
              </span>
            ))}
            {!mine.length && !role && <span className="text-[12.5px] text-text-3">Aucun Platoon pour l&apos;instant.</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/police/enquete/rapports/nouveau" className="btn btn-primary h-10"><FilePlus2 aria-hidden className="size-4" /> Nouveau rapport</Link>
          <Link href="?tab=calendrier" className="btn btn-ghost h-10"><CalendarDays aria-hidden className="size-4" /> Calendrier</Link>
          <Link href="/police/enquete/membres" className="btn btn-ghost h-10"><Users aria-hidden className="size-4" /> Membres</Link>
        </div>
      </div>
    </header>
  );
}

async function Overview({ a, me }: { a: MetroAccess; me: MeT }) {
  const [events, docs, vehicles, outfits, reports, dir] = await Promise.all([list<MetroEvent>("metro-event"), list<MetroDoc>("metro-doc"), list<MetroVehicle>("metro-vehicle"), list<MetroOutfit>("metro-outfit"), listMetroReports(), directory()]);
  const now = new Date();
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const upcoming = events.filter((e) => e.start.slice(0, 10) >= today && (concerned(a, me.username, e) || seesScope(a, e.pole))).sort((x, y) => x.start.localeCompare(y.start));
  const pending = upcoming.filter((e) => e.kind === "Convocation" && concerned(a, me.username, e) && !e.responses[me.username]);
  const myDocs = docs.filter((d) => seesScope(a, d.pole)).sort((x, y) => (y.updatedAt ?? y.createdAt).localeCompare(x.updatedAt ?? x.createdAt));
  const myVehicles = vehicles.filter((v) => seesScope(a, v.pole) && allowed(a, me, v));
  const myOutfits = outfits.filter((o) => o.pole === "all" || a.poles[o.pole]?.tier);
  const toFix = reports.filter((r) => r.createdBy === me.username && (r.status === "À corriger" || r.status === "Brouillon"));
  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {PLATOONS.map((p) => {
          const open = !!a.poles[p.slug].tier;
          const members = dir.agents.filter((x) => x.status !== "Suspendu" && x.profile?.roles.includes(p.role)).length;
          const body = (
            <>
              <PoleIcon slug={p.slug} size={34} />
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-semibold" style={{ color: open ? p.color : undefined }}>{p.name}</span>
                <span className="block truncate text-[12px] text-text-3">{p.code} · {members} membre{members > 1 ? "s" : ""}</span>
              </span>
            </>
          );
          return (
            <li key={p.slug}>
              {open ? (
                <Link href={`/police/enquete/poles/${p.slug}`} className="card flex h-full items-center gap-2.5 px-3 py-2.5 transition-colors duration-150 hover:bg-hover" style={{ borderTop: `3px solid ${p.color}` }}>{body}</Link>
              ) : (
                <div className="card flex h-full items-center gap-2.5 px-3 py-2.5 opacity-50" title="Réservé aux membres de ce Platoon">{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          {pending.length > 0 && (
            <section className="card border-warn/40 p-4" style={{ borderColor: "color-mix(in srgb, var(--warn) 45%, transparent)" }}>
              <h2 className="mb-2 text-[14px] font-semibold text-warn">Convocation{pending.length > 1 ? "s" : ""} à confirmer ({pending.length})</h2>
              <ul className="space-y-2">{pending.map((e) => <EventRow key={e.id} e={e} me={me.username} />)}</ul>
            </section>
          )}
          <Panel title="Prochains rendez-vous" action={<Link href="?tab=calendrier" className="text-[13px] text-accent hover:underline">Tout le calendrier</Link>}>
            {upcoming.filter((e) => !pending.includes(e)).length ? (
              <ul className="space-y-2 px-4 pb-4">{upcoming.filter((e) => !pending.includes(e)).slice(0, 5).map((e) => <EventRow key={e.id} e={e} me={me.username} />)}</ul>
            ) : (
              <Empty>Rien de prévu pour l&apos;instant.</Empty>
            )}
          </Panel>
        </div>

        <aside className="space-y-4">
          {toFix.length > 0 && (
            <Panel title="Mes rapports en attente">
              <ul className="space-y-1 px-4 pb-4">
                {toFix.slice(0, 4).map((r) => (
                  <li key={r.id}>
                    <Link href={`/police/enquete/rapports/${r.id}`} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] hover:bg-hover">
                      <span className="min-w-0 flex-1 truncate">{r.title}</span>
                      <Badge tone={r.status === "À corriger" ? "warn" : "neutral"}>{r.status}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel title="Bibliothèque" action={<Link href="?tab=bibliotheque" className="text-[13px] text-accent hover:underline">Tout voir</Link>}>
            {myDocs.length ? (
              <ul className="space-y-0.5 px-3 pb-3">
                {myDocs.slice(0, 4).map((d) => (
                  <li key={d.id}>
                    <Link href={`?tab=bibliotheque&doc=${d.id}`} className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-hover">
                      <BookOpen aria-hidden className="size-4 shrink-0" style={{ color: colorOf(d.pole) }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium">{d.title}</span>
                        <span className="block truncate text-[11.5px] text-text-3">{d.category} · {scopeName(d.pole)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Aucun règlement publié.</Empty>
            )}
          </Panel>
          <Panel title="Mon matériel" action={<Link href="?tab=materiel" className="text-[13px] text-accent hover:underline">Détails</Link>}>
            <div className="grid grid-cols-2 gap-2 px-4 pb-4">
              <Link href="?tab=materiel" className="rounded-md border border-line px-3 py-2 hover:bg-hover">
                <Car aria-hidden className="size-4 text-accent" />
                <p className="tabular mt-1 text-[20px] font-bold">{myVehicles.length}</p>
                <p className="text-[12px] text-text-3">véhicule{myVehicles.length > 1 ? "s" : ""} autorisé{myVehicles.length > 1 ? "s" : ""}</p>
              </Link>
              <Link href="?tab=materiel" className="rounded-md border border-line px-3 py-2 hover:bg-hover">
                <Shirt aria-hidden className="size-4 text-accent" />
                <p className="tabular mt-1 text-[20px] font-bold">{myOutfits.length}</p>
                <p className="text-[12px] text-text-3">tenue{myOutfits.length > 1 ? "s" : ""} de mes Platoons</p>
              </Link>
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

/** Événement à venir avec réponse de présence en un clic. */
function EventRow({ e, me }: { e: MetroEvent; me: string }) {
  const mine = e.responses[me]?.answer;
  const c = colorOf(e.pole);
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-md border border-line px-3 py-2" style={{ borderLeft: `3px solid ${c}` }}>
      <div className="tabular w-12 shrink-0 text-center leading-tight">
        <p className="text-[18px] font-bold">{e.start.slice(8, 10)}</p>
        <p className="text-[11px] text-text-3 uppercase">{SHORT_MONTHS[Number(e.start.slice(5, 7)) - 1]}</p>
      </div>
      <Link href={`?tab=calendrier&m=${e.start.slice(0, 7)}&e=${e.id}`} className="min-w-0 flex-1 basis-40 hover:underline">
        <p className="truncate text-[13.5px] font-medium">{e.title}</p>
        <p className="truncate text-[12px] text-text-3">{e.kind} · {e.start.slice(11, 16)}{e.place && ` · ${e.place}`} · {scopeName(e.pole)}</p>
      </Link>
      <div className="flex gap-1">
        {(["Présent", "Absent"] as const).map((x) => (
          <form key={x} action={answerEvent}>
            <input type="hidden" name="id" value={e.id} />
            <input type="hidden" name="answer" value={x} />
            <button type="submit" aria-pressed={mine === x} className={cn("btn h-8 px-2.5 text-[12.5px]", mine === x ? (x === "Présent" ? "btn-primary" : "btn-danger") : "btn-ghost")}>{x}</button>
          </form>
        ))}
      </div>
    </li>
  );
}

/* ---------- Calendrier ---------- */

const concerned = (a: MetroAccess, me: string, e: MetroEvent) => (e.kind === "Convocation" && e.invitees.length ? e.invitees.includes(me) : seesScope(a, e.pole));

async function Calendar({ a, me, month, selected, scopes }: { a: MetroAccess; me: string; month: string; selected: string; scopes: { value: string; label: string }[] }) {
  const [all, dir] = await Promise.all([list<MetroEvent>("metro-event"), directory()]);
  const events = all.filter((e) => concerned(a, me, e) || seesScope(a, e.pole) || canPlanFor(a, e.pole)).sort((x, y) => x.start.localeCompare(y.start));
  const now = new Date();
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const m = /^\d{4}-\d{2}$/.test(month) ? month : today.slice(0, 7);
  const [y, mo] = m.split("-").map(Number);
  const first = new Date(y, mo - 1, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(y, mo, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) => {
    const d = i - offset + 1;
    return d >= 1 && d <= days ? `${m}-${pad(d)}` : null;
  });
  const shift = (n: number) => {
    const d = new Date(y, mo - 1 + n, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  };
  const ev = events.find((e) => e.id === selected);
  const upcoming = events.filter((e) => e.start.slice(0, 10) >= today).slice(0, 5);
  const pending = events.filter((e) => e.kind === "Convocation" && e.start.slice(0, 10) >= today && concerned(a, me, e) && !e.responses[me]);
  const agents = dir.agents.filter((x) => x.status !== "Suspendu" && x.profile?.divisions.includes("Metropolitan Division")).map((x) => ({ value: x.id, label: `${x.matricule} | ${fullName(x)}` }));

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <section className="card min-w-0 overflow-hidden">
        <header className="flex items-center gap-2 border-b border-line px-3 py-2">
          <Link href={`?m=${shift(-1)}`} aria-label="Mois précédent" className="grid size-9 place-items-center rounded-md text-text-2 hover:bg-hover"><ChevronLeft aria-hidden className="size-4" /></Link>
          <h2 className="min-w-36 text-center text-[15px] font-semibold capitalize">{MONTHS[mo - 1]} {y}</h2>
          <Link href={`?m=${shift(1)}`} aria-label="Mois suivant" className="grid size-9 place-items-center rounded-md text-text-2 hover:bg-hover"><ChevronRight aria-hidden className="size-4" /></Link>
          {m !== today.slice(0, 7) && <Link href="?" className="btn btn-ghost h-8 text-[12.5px]">Aujourd&apos;hui</Link>}
          <span className="flex-1" />
          {scopes.length > 0 && <EventForm scopes={scopes} agents={agents} />}
        </header>
        <div className="grid grid-cols-7 border-b border-line text-center text-[11.5px] font-medium tracking-wide text-text-3 uppercase">
          {DAYS.map((d) => <span key={d} className="py-1.5">{d}</span>)}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((d, i) => {
            const own = d ? events.filter((e) => e.start.startsWith(d)) : [];
            return (
              <div key={i} className={cn("min-h-[76px] border-r border-b border-line p-1 [&:nth-child(7n)]:border-r-0", !d && "bg-raised/30")}>
                {d && (
                  <>
                    <p className={cn("tabular mb-0.5 px-1 text-[12px]", d === today ? "inline-block rounded bg-accent px-1.5 font-semibold text-white" : "text-text-3")}>{Number(d.slice(8))}</p>
                    <ul className="space-y-0.5">
                      {own.slice(0, 2).map((e) => (
                        <li key={e.id}>
                          <Link href={`?m=${m}&e=${e.id}`} className={cn("block truncate rounded px-1 py-0.5 text-[11.5px] leading-tight hover:brightness-125", e.id === selected && "ring-1 ring-text")} style={{ background: `${colorOf(e.pole)}26`, color: colorOf(e.pole) }}>
                            <span className="tabular">{e.start.slice(11, 16)}</span> {e.title}
                          </Link>
                        </li>
                      ))}
                      {own.length > 2 && <li><Link href={`?m=${m}&e=${own[2].id}`} className="block px-1 text-[11px] text-text-3 hover:text-text">+{own.length - 2} autre{own.length > 3 ? "s" : ""}</Link></li>}
                    </ul>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <aside className="space-y-4">
        {ev ? (
          <EventDetail ev={ev} a={a} me={me} name={dir.agentName} scopes={scopes} agents={agents} month={m} />
        ) : (
          <>
            {pending.length > 0 && (
              <Panel title={`Convocations à confirmer (${pending.length})`}>
                <ul className="space-y-2 px-4 pb-4">{pending.map((e) => <EventLine key={e.id} e={e} />)}</ul>
              </Panel>
            )}
            <Panel title="À venir">
              {upcoming.length ? <ul className="space-y-2 px-4 pb-4">{upcoming.map((e) => <EventLine key={e.id} e={e} />)}</ul> : <Empty>Rien de prévu.</Empty>}
            </Panel>
          </>
        )}
      </aside>
    </div>
  );
}

function EventLine({ e }: { e: MetroEvent }) {
  return (
    <li>
      <Link href={`?m=${e.start.slice(0, 7)}&e=${e.id}`} className="block rounded-md border border-line px-3 py-2 hover:bg-hover" style={{ borderLeft: `3px solid ${colorOf(e.pole)}` }}>
        <p className="truncate text-[13.5px] font-medium">{e.title}</p>
        <p className="truncate text-[12px] text-text-3">{e.kind} · {dayLabel(e.start)} à {e.start.slice(11, 16)}</p>
      </Link>
    </li>
  );
}

function EventDetail({ ev, a, me, name, scopes, agents, month }: { ev: MetroEvent; a: MetroAccess; me: string; name: (id: string) => string; scopes: { value: string; label: string }[]; agents: { value: string; label: string }[]; month: string }) {
  const mine = ev.responses[me]?.answer;
  const plan = canPlanFor(a, ev.pole);
  const answers = Object.entries(ev.responses);
  const isConcerned = concerned(a, me, ev);
  return (
    <section className="card p-4" style={{ borderTop: `3px solid ${colorOf(ev.pole)}` }}>
      <div className="flex items-start gap-2">
        <Badge tone={ev.kind === "Convocation" ? "warn" : "accent"}>{ev.kind}</Badge>
        <span className="flex-1" />
        <Link href={`?m=${month}`} className="text-[12.5px] text-text-3 hover:text-text">Fermer</Link>
      </div>
      <h2 className="mt-2 text-[16px] font-semibold">{ev.title}</h2>
      <div className="mt-1.5 space-y-1 text-[13px] text-text-2">
        <p className="flex items-center gap-1.5"><CalendarDays aria-hidden className="size-3.5 text-text-3" /> {dayLabel(ev.start)}</p>
        <p className="flex items-center gap-1.5"><Clock aria-hidden className="size-3.5 text-text-3" /> {ev.start.slice(11, 16)}{ev.end && ` – ${ev.end}`}</p>
        {ev.place && <p className="flex items-center gap-1.5"><MapPin aria-hidden className="size-3.5 text-text-3" /> {ev.place}</p>}
        <ScopeTag scope={ev.pole} />
      </div>
      {ev.description && <p className="mt-2 text-[13px] whitespace-pre-line text-text-2">{ev.description}</p>}
      {ev.kind === "Convocation" && ev.invitees.length > 0 && <p className="mt-2 text-[12.5px] text-text-3">Convoqués : {ev.invitees.map(name).join(", ")}</p>}
      {isConcerned && (
        <div className="mt-3 border-t border-line pt-3">
          <p className="mb-1.5 text-[12px] font-medium tracking-wide text-text-2 uppercase">Ma présence</p>
          <div className="flex flex-wrap gap-1.5">
            {ANSWERS.map((x) => (
              <form key={x} action={answerEvent}>
                <input type="hidden" name="id" value={ev.id} />
                <input type="hidden" name="answer" value={x} />
                <button type="submit" aria-pressed={mine === x} className={cn("btn h-9", mine === x ? (x === "Présent" ? "btn-primary" : x === "Absent" ? "btn-danger" : "btn-primary") : "btn-ghost")}>{x}</button>
              </form>
            ))}
          </div>
        </div>
      )}
      <div className="mt-3 border-t border-line pt-3">
        <p className="mb-1.5 text-[12px] font-medium tracking-wide text-text-2 uppercase">Réponses ({answers.length})</p>
        {answers.length ? (
          <ul className="max-h-40 space-y-1 overflow-y-auto text-[12.5px]">
            {answers.map(([id, r]) => (
              <li key={id} className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate">{name(id)}</span>
                <Badge tone={r.answer === "Présent" ? "ok" : r.answer === "Absent" ? "danger" : "warn"}>{r.answer}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[12.5px] text-text-3">Personne n&apos;a encore répondu.</p>
        )}
      </div>
      {plan && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
          <EventForm event={ev} scopes={scopes.some((s) => s.value === ev.pole) ? scopes : [{ value: ev.pole, label: scopeName(ev.pole) }, ...scopes]} agents={agents} />
          <ConfirmAction danger action={deleteEvent.bind(null, ev.id)} ask={`Supprimer « ${ev.title} » ?`}>Supprimer</ConfirmAction>
        </div>
      )}
    </section>
  );
}

/* ---------- Bibliothèque ---------- */

async function Library({ a, me, selected, filter, scopes }: { a: MetroAccess; me: Awaited<ReturnType<typeof requireMe>>; selected: string; filter: string; scopes: { value: string; label: string }[] }) {
  const [all, dir] = await Promise.all([list<MetroDoc>("metro-doc"), directory()]);
  const docs = all.filter((d) => seesScope(a, d.pole)).sort((x, y) => x.title.localeCompare(y.title, "fr"));
  const shown = docs.filter((d) => !filter || d.pole === filter);
  const doc = docs.find((d) => d.id === selected) ?? shown[0];
  if (doc) await logView(me, "Règlement", doc.title, `/police/enquete?tab=bibliotheque&doc=${doc.id}`);
  const filters = [{ key: "", label: "Tout" }, { key: "all", label: "Toute la Metro" }, ...PLATOONS.filter((p) => seesScope(a, p.slug)).map((p) => ({ key: p.slug, label: p.name }))];
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {filters.map((f) => (
          <Link key={f.key} href={`?tab=bibliotheque${f.key ? `&p=${f.key}` : ""}`} aria-current={filter === f.key ? "page" : undefined} className={cn("flex h-8 items-center rounded-full border px-3 text-[13px] text-text-2 hover:bg-hover", filter === f.key ? "border-accent bg-accent-soft font-medium text-text" : "border-line")}>
            {f.label}
          </Link>
        ))}
        <span className="flex-1" />
        {scopes.length > 0 && <DocForm scopes={scopes} />}
      </div>
      {docs.length ? (
        <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
          <nav aria-label="Documents" className="card max-h-[520px] overflow-y-auto p-2">
            {DOC_CATEGORIES.map((c) => {
              const inCat = shown.filter((d) => d.category === c);
              if (!inCat.length) return null;
              return (
                <div key={c} className="mb-2">
                  <p className="px-2 pt-1 pb-1 text-[11.5px] font-medium tracking-wide text-text-3 uppercase">{c}</p>
                  {inCat.map((d) => (
                    <Link key={d.id} href={`?tab=bibliotheque${filter ? `&p=${filter}` : ""}&doc=${d.id}`} aria-current={d.id === doc?.id ? "page" : undefined} className={cn("flex items-center gap-2 rounded-md px-2 py-2 text-[13.5px] hover:bg-hover", d.id === doc?.id && "bg-accent-soft font-medium")}>
                      <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: colorOf(d.pole) }} />
                      <span className="truncate">{d.title}</span>
                    </Link>
                  ))}
                </div>
              );
            })}
            {!shown.length && <Empty>Aucun document pour ce filtre.</Empty>}
          </nav>
          {doc && (
            <article className="card min-w-0 p-5">
              <header className="mb-3 flex flex-wrap items-start gap-3 border-b border-line pb-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-text-3">{doc.category}</p>
                  <h2 className="text-[18px] font-semibold">{doc.title}</h2>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12.5px] text-text-3">
                    <ScopeTag scope={doc.pole} />
                    <span>{doc.updatedAt ? `Mis à jour le ${dayLabel(doc.updatedAt)} par ${dir.agentName(doc.updatedBy)}` : `Publié le ${dayLabel(doc.createdAt)} par ${dir.agentName(doc.createdBy)}`}</span>
                  </p>
                </div>
                {canPlanFor(a, doc.pole) && (
                  <div className="flex gap-2">
                    <DocForm doc={doc} scopes={scopes} />
                    <ConfirmAction danger action={deleteDoc.bind(null, doc.id)} ask={`Supprimer « ${doc.title} » ? Une copie reste dans le journal.`}>Supprimer</ConfirmAction>
                  </div>
                )}
              </header>
              <div className="rich text-[14px] leading-relaxed" dangerouslySetInnerHTML={{ __html: sanitizeHtml(doc.html) }} />
            </article>
          )}
        </div>
      ) : (
        <Panel><Empty>Aucun règlement publié.{scopes.length ? " Publiez le premier avec « Nouveau document »." : ""}</Empty></Panel>
      )}
    </>
  );
}

/* ---------- Matériel ---------- */

const TIER_LEVEL = { command: 0, lead: 2, supervisor: 3, member: 4, trainee: 5 } as const;
/** Niveau Metro de l'agent (index dans METRO_RANKS) : CO, ACO, puis son meilleur grade de Platoon. */
function metroLevel(a: MetroAccess) {
  if (a.co) return 0;
  if (a.aco) return 1;
  return Math.min(99, ...PLATOONS.map((p) => (a.poles[p.slug].tier ? TIER_LEVEL[a.poles[p.slug].tier!] : 99)));
}

/** L'agent peut-il prendre ce véhicule ? Grade Metro pour toute la division, grade du Platoon sinon. */
function allowed(a: MetroAccess, me: Awaited<ReturnType<typeof requireMe>>, v: MetroVehicle) {
  if (a.command || isHighRank(me)) return true;
  if (v.pole === "all") {
    const need = (METRO_RANKS as readonly string[]).indexOf(v.minRank);
    // Ancienne accréditation enregistrée avec un grade LSPD
    if (need < 0) return GRADES.indexOf(me.grade) >= GRADES.indexOf(v.minRank);
    return metroLevel(a) <= need;
  }
  const right = a.poles[v.pole];
  const ranks = platoon(v.pole)!.ranks as readonly string[];
  return !!right?.tier && !!right.rank && ranks.indexOf(right.rank) <= ranks.indexOf(v.minRank);
}

async function Material({ a, me, scopes }: { a: MetroAccess; me: Awaited<ReturnType<typeof requireMe>>; scopes: { value: string; label: string }[] }) {
  const [vehicles, outfits] = await Promise.all([list<MetroVehicle>("metro-vehicle"), list<MetroOutfit>("metro-outfit")]);
  const order = (s: Scope) => (s === "all" ? -1 : PLATOONS.findIndex((p) => p.slug === s));
  const vs = vehicles.filter((v) => seesScope(a, v.pole)).sort((x, y) => order(x.pole) - order(y.pole) || x.model.localeCompare(y.model, "fr"));
  const os = outfits.filter((o) => seesScope(a, o.pole)).sort((x, y) => order(x.pole) - order(y.pole) || x.name.localeCompare(y.name, "fr"));
  const ranks: Record<string, readonly string[]> = { all: METRO_RANKS, ...Object.fromEntries(PLATOONS.map((p) => [p.slug, p.ranks])) };
  return (
    <ZoomArea className="space-y-4">
      <Panel title={<span className="flex items-center gap-2"><Car aria-hidden className="size-4 text-accent" /> Accréditations véhicules</span>} action={scopes.length > 0 && <VehicleForm scopes={scopes} ranks={ranks} />}>
        {vs.length ? (
          <ul className="divide-y divide-line border-t border-line">
            {vs.map((v) => {
              const ok = allowed(a, me, v);
              return (
                <li key={v.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5">
                  <div className="relative grid h-12 w-20 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-raised">
                    {v.photo ? <ImageZoom src={v.photo} alt={v.model} buttonClass="absolute inset-0 h-full cursor-zoom-in" className="size-full object-cover" /> : <Car aria-hidden className="size-5 text-text-3" />}
                  </div>
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="truncate text-[14px] font-semibold">{v.model} <span className="font-normal text-text-3">· {v.category}</span></p>
                    <p className="flex flex-wrap items-center gap-x-3 text-[12.5px] text-text-3"><ScopeTag scope={v.pole} /> <span>À partir de : <span className="font-medium text-text">{v.minRank}</span></span></p>
                    {v.notes && <p className="truncate text-[12px] text-text-3">{v.notes}</p>}
                  </div>
                  <Badge tone={ok ? "ok" : "neutral"}>{ok ? "Autorisé" : "Non autorisé"}</Badge>
                  {canPlanFor(a, v.pole) && (
                    <div className="flex items-center gap-1">
                      <VehicleForm vehicle={v} scopes={scopes} ranks={ranks} />
                      <RowDelete action={deleteMaterial.bind(null, "metro-vehicle", v.id)} label={`l'accréditation ${v.model}`} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>Aucun véhicule. Indiquez pour chaque véhicule le grade minimum pour le prendre.</Empty>
        )}
      </Panel>
      <Panel title={<span className="flex items-center gap-2"><Shirt aria-hidden className="size-4 text-accent" /> Tenues</span>} action={scopes.length > 0 && <OutfitForm scopes={scopes} />}>
        {os.length ? (
          <ul className="grid gap-3 px-5 pb-5 sm:grid-cols-2 xl:grid-cols-3">
            {os.map((o) => (
              <li key={o.id} className="overflow-hidden rounded-[var(--radius)] border border-line" style={{ borderTop: `3px solid ${colorOf(o.pole)}` }}>
                <div className="relative grid h-44 place-items-center overflow-hidden bg-raised">
                  {o.photo ? <ImageZoom src={o.photo} alt={o.name} caption={`${o.name} · ${o.code}`} buttonClass="absolute inset-0 h-full cursor-zoom-in" className="size-full object-cover object-top" /> : <Shirt aria-hidden className="size-8 text-text-3" />}
                </div>
                <div className="p-3">
                  <p className="truncate text-[14px] font-semibold">{o.name}</p>
                  <ScopeTag scope={o.pole} />
                  <div className="mt-2 flex items-center gap-1 rounded-md border border-line bg-raised px-2 py-1">
                    <code className="min-w-0 flex-1 truncate text-[12.5px]">{o.code}</code>
                    <CopyButton value={o.code} label="Copier le code" />
                  </div>
                  {o.notes && <p className="mt-1.5 text-[12.5px] text-text-2">{o.notes}</p>}
                  {canPlanFor(a, o.pole) && (
                    <div className="mt-2 flex items-center gap-1">
                      <OutfitForm outfit={o} scopes={scopes} />
                      <RowDelete action={deleteMaterial.bind(null, "metro-outfit", o.id)} label={`la tenue ${o.name}`} />
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Aucune tenue. Ajoutez le code et une photo de chaque tenue par Platoon.</Empty>
        )}
      </Panel>
    </ZoomArea>
  );
}
