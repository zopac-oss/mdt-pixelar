import { PhotoPaste } from "./PhotoPaste";
import { CitizenActions } from "./CitizenActions";
import { prisonEnd, type SimpleEntry } from "../../registry/simple";
import { braceletFields, warrantFields, prisonFields, statementFields, summonsFields, ticketFields } from "../../registry/specs";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BadgeCheck, CalendarClock, Landmark, Receipt, Watch, Contact, FolderOpen, History, IdCard, NotebookPen, Printer, TriangleAlert } from "lucide-react";
import {
  ageAt,
  directory,
  formatDate,
  formatDateTime,
  fullName,
  getCharge,
  getCitizen,
  isOnRecord,
  listBracelets,
  listGroups,
  listIncidents,
  listReports,
  listStatements,
  listVehicles,
  listWarrants,
  listWeapons,
  listSimple,
  nowIso,
  type ArrestReport,
  type Bracelet,
  type Citizen,
  type Directory,
  type Incident,
  type IncidentRole,
  type Statement,
  type Vehicle,
  type Warrant,
  type Weapon,
} from "@/lib/data";
import { getMe } from "@/lib/me";
import { incidentTitle } from "@/lib/data/incident-title";
import { isHighRank } from "@/lib/me";
import { deleteCitizen } from "../actions";
import { Pencil, Trash2 } from "lucide-react";
import { Badge, CategoryBadge, Empty, Field, Panel, StatusBadge, BackLink } from "@/components/ui";
import Loading from "../../loading";
import { cn } from "@/lib/cn";

const TABS = [
  { id: "identite", label: "Identité" },
  { id: "judiciaire", label: "Judiciaire" },
  { id: "biens", label: "Biens" },
  { id: "declarations", label: "Déclarations" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export async function generateMetadata({ params }: PageProps<"/police/citizens/[id]">) {
  const { id } = await params;
  const c = await getCitizen(id);
  return { title: c ? fullName(c) : "Citoyen introuvable" };
}

export default function CitizenPage({ params, searchParams }: PageProps<"/police/citizens/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <CitizenView params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CitizenView({
  params,
  searchParams,
}: Pick<PageProps<"/police/citizens/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const sp = await searchParams;
  const c = await getCitizen(id);
  if (!c) notFound();
  const tab: TabId = TABS.some((t) => t.id === sp.tab) ? (sp.tab as TabId) : "identite";

  const [allReports, allIncidents, allWarrants, allBracelets, allVehicles, allWeapons, allStatements, dir, now, me, allSummons, allTickets, allPrison, groups] = await Promise.all([
    listReports(), listIncidents(), listWarrants(), listBracelets(), listVehicles(), listWeapons(), listStatements(), directory(), nowIso(), getMe(),
    listSimple("summons"), listSimple("ticket"), listSimple("prison"), listGroups(),
  ]);
  const data: CitizenData = {
    reports: allReports.filter((r) => r.citizenIds.includes(c.id)),
    incidents: allIncidents.flatMap((i) => {
      const role = i.people.find((p) => p.citizenId === c.id)?.role;
      // Copie d'affichage : le titre porte les gangs impliqués
      return role ? [{ incident: { ...i, title: incidentTitle(i, groups) }, role }] : [];
    }),
    warrants: allWarrants.filter((w) => w.citizenId === c.id),
    bracelets: allBracelets.filter((b) => b.citizenId === c.id),
    vehicles: allVehicles.filter((v) => v.ownerId === c.id),
    weapons: allWeapons.filter((w) => w.ownerId === c.id),
    statements: allStatements.filter((s) => s.citizenId === c.id),
    summons: allSummons.filter((e) => e.citizen === c.id),
    tickets: allTickets.filter((e) => e.citizen === c.id),
    prison: allPrison.filter((e) => e.citizen === c.id),
    now,
    dir,
  };
  const jailed = data.prison.find((p) => p.status === "Incarcéré" && prisonEnd(p) > now);
  const braceleted = data.bracelets.find((b) => b.status === "Actif" && b.endsAt > now);
  const warrants = data.warrants.filter((w) => w.status === "Actif");
  const counts: Record<TabId, number> = {
    identite: 0,
    judiciaire: data.reports.length + data.warrants.length + data.incidents.length + data.summons.length + data.tickets.length + data.prison.length,
    biens: data.vehicles.length + data.weapons.length,
    declarations: data.statements.length,
  };

  return (
    <>
      <BackLink href="/police/citizens">Citoyens</BackLink>

      {warrants.length > 0 && (
        <section role="alert" aria-label="Recherché" className="mb-4 overflow-hidden rounded-[var(--radius-lg)] border border-warn/35 bg-[linear-gradient(90deg,rgba(245,185,71,0.13),rgba(245,185,71,0.04))]">
          <header className="flex items-center gap-2.5 border-b border-warn/20 px-5 py-3">
            <TriangleAlert aria-hidden className="size-5 shrink-0 text-warn" />
            <h2 className="text-[14px] font-semibold tracking-wide text-warn uppercase">Recherché</h2>
            <span className="tabular rounded-full bg-warn/15 px-2 text-[12px] font-medium text-warn">
              {warrants.length} mandat{warrants.length > 1 ? "s" : ""} actif{warrants.length > 1 ? "s" : ""}
            </span>
          </header>
          <ul className="divide-y divide-warn/15">
            {warrants.map((w) => (
              <li key={w.id} className="px-5 py-2.5 text-[14px]">
                <span className="font-medium">{w.reason}</span>
                <span className="block text-[12.5px] text-text-2">
                  Émis par {w.issuedBy} le {formatDateTime(w.issuedAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {jailed && (
        <div className="mb-4 flex items-center gap-3 rounded-[var(--radius-lg)] border border-line-strong bg-raised px-5 py-3 text-[14px]">
          <Landmark aria-hidden className="size-5 shrink-0 text-text-2" />
          <span>
            <span className="font-semibold">En prison fédérale</span> jusqu&apos;au {formatDateTime(prisonEnd(jailed))}. {jailed.reason}
          </span>
        </div>
      )}
      {braceleted && (
        <div className="mb-4 flex items-center gap-3 rounded-[var(--radius-lg)] border border-line-strong bg-raised px-5 py-3 text-[14px]">
          <Watch aria-hidden className="size-5 shrink-0 text-text-2" />
          <span>
            <span className="font-semibold">Bracelet électronique</span> jusqu&apos;au {formatDateTime(braceleted.endsAt)}.
          </span>
        </div>
      )}
      {c.dangerous && (
        <div className="mb-4 flex items-center gap-3 rounded-[var(--radius-lg)] border border-danger/30 bg-danger-soft px-5 py-3 text-[14px]">
          <TriangleAlert aria-hidden className="size-5 shrink-0 text-danger" />
          <span className="font-semibold">Individu dangereux.</span>
        </div>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="order-2 min-w-0 lg:order-1">
          <nav aria-label="Sections du dossier" className="mb-5 flex gap-1 overflow-x-auto rounded-full border border-line bg-panel p-1 [scrollbar-width:none] sm:w-fit">
            {TABS.map((t) => (
              <Link
                key={t.id}
                href={`/police/citizens/${c.id}?tab=${t.id}`}
                scroll={false}
                replace
                aria-current={tab === t.id ? "page" : undefined}
                className={cn(
                  "flex h-8 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] transition-colors duration-150",
                  tab === t.id ? "bg-raised font-medium text-text shadow-[inset_0_0_0_1px_var(--line-strong)]" : "text-text-2 hover:text-text",
                )}
              >
                {t.label}
                {counts[t.id] > 0 && <span className="tabular text-[11.5px] text-text-3">{counts[t.id]}</span>}
              </Link>
            ))}
          </nav>

          {tab === "identite" && <Identity c={c} now={now} d={data} />}
          {tab === "judiciaire" && <Judicial d={data} />}
          {tab === "biens" && <Assets d={data} />}
          {tab === "declarations" && <Statements d={data} />}
        </div>

        <aside className="order-1 space-y-4 lg:sticky lg:top-[calc(var(--topbar-h)+8px)] lg:order-2">
          <div className="mx-auto max-w-[300px] lg:max-w-none">
            <PhotoPaste id={c.id} name={fullName(c)} photo={c.photo} />
          </div>
          <div>
            <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em]">{fullName(c)}</h1>
            <p className="mt-0.5 text-[13.5px] text-text-2">{c.job ?? "Sans emploi connu"}</p>
          </div>
          <div className="grid gap-2">
            <CitizenActions
              citizenId={c.id}
              name={fullName(c)}
              forms={{
                summons: summonsFields(c.id),
                ticket: ticketFields(c.id),
                complaint: statementFields("Plainte", c.id),
                deposition: statementFields("Déposition", c.id),
                bracelet: braceletFields(c.id),
                prison: prisonFields(c.id),
                wanted: warrantFields(c.id),
              }}
            />
            <Link href={`/police/citizens/${c.id}/modifier`} className="btn btn-ghost h-10">
              <Pencil aria-hidden className="size-4" />
              Modifier la fiche
            </Link>
            <Link href={`/police/citizens/${c.id}/casier`} className="btn btn-ghost h-10">
              <Printer aria-hidden className="size-4" />
              Imprimer le casier judiciaire
            </Link>
            {isHighRank(me) && (
              <form action={deleteCitizen}>
                <input type="hidden" name="id" value={c.id} />
                <button type="submit" className="btn btn-ghost h-10 w-full text-danger" title="Supprimer la fiche (Lieutenant et plus)">
                  <Trash2 aria-hidden className="size-4" />
                  Supprimer la fiche
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}

type CitizenData = {
  reports: ArrestReport[];
  incidents: { incident: Incident; role: IncidentRole }[];
  warrants: Warrant[];
  bracelets: Bracelet[];
  vehicles: Vehicle[];
  weapons: Weapon[];
  statements: Statement[];
  summons: SimpleEntry[];
  tickets: SimpleEntry[];
  prison: SimpleEntry[];
  now: string;
  dir: Directory;
};

function Identity({ c, now, d }: { c: Citizen; now: string; d: CitizenData }) {
  const record = d.reports.filter(isOnRecord).slice(0, 5);
  const open = d.reports.filter((r) => !isOnRecord(r) && r.status !== "Brouillon");
  return (
    <div className="space-y-4">
      <Panel title="Coordonnées" icon={Contact}>
        <dl className="grid gap-x-8 gap-y-4 px-5 pb-5 sm:grid-cols-2">
          {([
            ["Téléphone", c.phone],
            ["Date de naissance", c.birthDate ? `${formatDate(c.birthDate)} · ${ageAt(c.birthDate, now)} ans` : undefined],
            ["Adresse", c.address],
            ["Appartenance", c.affiliation],
          ] as const).map(([k, v]) => (
            <div key={k}>
              <dt className="text-[12.5px] text-text-3">{k}</dt>
              <dd className="tabular mt-0.5 text-[14.5px]">{v || <span className="text-text-3">Non renseigné</span>}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel title="Permis et licences" icon={IdCard}>
        {c.licenses.length ? (
          <ul className="divide-y divide-line px-5 pb-2">
            {c.licenses.map((l) => (
              <li key={l.label} className="flex items-center justify-between py-3 text-[13.5px]">
                {l.label}
                {l.valid ? <Badge tone="ok">Validé</Badge> : <Badge tone="danger">Suspendu</Badge>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 pb-5 text-[13.5px] text-text-3">Aucun permis ni licence.</p>
        )}
      </Panel>

      <Panel title="Dossier en cours" icon={FolderOpen}>
        {open.length ? (
          <ul className="divide-y divide-line px-5 pb-2">
            {open.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-3 text-[13.5px]">
                <Link href={`/police/registry/arrest-reports/${r.id}`} className="flex-1 hover:underline">{r.title}</Link>
                <span className="ident text-[12.5px] text-text-3">{r.number}</span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 pb-5 text-[13.5px] text-text-3">Aucun dossier en cours.</p>
        )}
      </Panel>

      <Panel title="Antécédents" icon={History}>
        {record.length ? (
          <ul className="divide-y divide-line px-5 pb-2">
            {record.map((r) => (
              <li key={r.id} className="flex gap-5 py-3 text-[13.5px]">
                <span className="w-24 shrink-0 text-text-3">{formatDate(r.createdAt)}</span>
                <span className="min-w-0">
                  <Link href={`/police/registry/arrest-reports/${r.id}`} className="text-ok hover:underline">{r.title}</Link>
                  <span className="block text-[12.5px] text-text-3">{d.dir.agentName(r.authorId)} · <span className="ident">{r.number}</span></span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 pb-5 text-[13.5px] text-text-3">Aucun antécédent.</p>
        )}
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Signalement" icon={BadgeCheck}>
          <dl className="divide-y divide-line px-5 pb-2">
            <Field label="Sexe">{c.sex}</Field>
            <Field label="Taille">{c.height ? `${c.height} cm` : undefined}</Field>
            <Field label="Poids">{c.weight ? `${c.weight} kg` : undefined}</Field>
            <Field label="Ethnie">{c.ethnicity}</Field>
            <Field label="Cheveux">{c.hairColor}</Field>
            <Field label="Yeux">{c.eyeColor}</Field>
          </dl>
        </Panel>
        <Panel title="Notes" icon={NotebookPen}>
          <p className="px-5 pb-5 text-[13.5px] whitespace-pre-line text-text-2">
            {c.notes ?? <span className="text-text-3">Aucune note sur ce citoyen.</span>}
          </p>
        </Panel>
      </div>
    </div>
  );
}

function Judicial({ d }: { d: CitizenData }) {
  const { reports, warrants, bracelets, incidents } = d;
  const record = reports.filter(isOnRecord);

  const recordLines = record.flatMap((r) =>
    r.charges.flatMap((ch) => {
      const charge = getCharge(ch.code);
      return charge ? [{ report: r, charge, count: ch.count }] : [];
    }),
  );

  return (
    <div className="space-y-5">
      <Panel title="Casier judiciaire" action={<span className="text-[12.5px] text-text-3">Seuls les rapports jugés y figurent</span>}>
        {recordLines.length ? (
          <table className="w-full text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-line text-[12.5px] text-text-3">
                <th scope="col" className="py-2.5 pl-5 font-medium">Chef d&apos;inculpation</th>
                <th scope="col" className="py-2.5 font-medium">Catégorie</th>
                <th scope="col" className="py-2.5 font-medium">Rapport</th>
                <th scope="col" className="py-2.5 pr-5 text-right font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {recordLines.map((l, i) => (
                <tr key={i}>
                  <td className="py-3 pl-5">{l.count > 1 && <span className="text-text-3">{l.count} × </span>}{l.charge.label}</td>
                  <td className="py-3"><CategoryBadge category={l.charge.category} /></td>
                  <td className="py-3"><Link href={`/police/registry/arrest-reports/${l.report.id}`} className="font-mono text-[12.5px] text-accent-ink hover:underline underline-offset-4">{l.report.number}</Link></td>
                  <td className="tabular py-3 pr-5 text-right text-text-2">{formatDate(l.report.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>Casier vierge.</Empty>
        )}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Rapports d'arrestation">
          {reports.length ? (
            <ul className="divide-y divide-line">
              {reports.map((r) => (
                <li key={r.id}>
                  <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link flex items-center gap-3 px-5 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{r.title}</span>
                      <span className="block text-[12.5px] text-text-3">{r.number} · {formatDate(r.createdAt)}</span>
                    </span>
                    <StatusBadge status={r.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Aucun rapport.</Empty>
          )}
        </Panel>

        <Panel title="Incidents">
          {incidents.length ? (
            <ul className="divide-y divide-line">
              {incidents.map(({ incident, role }) => (
                <li key={incident.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium">{incident.title}</span>
                    <span className="block text-[12.5px] text-text-3">{incident.closedAt ? "Clôturé" : "En cours"} · {incident.location}</span>
                  </span>
                  <Badge tone={role === "Suspect" || role === "Complice" ? "danger" : role === "Otage" || role === "Victime" ? "warn" : "neutral"}>{role}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Lié à aucun incident.</Empty>
          )}
        </Panel>

        <Panel title="Mandats">
          {warrants.length ? (
            <ul className="divide-y divide-line">
              {warrants.map((w) => (
                <li key={w.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px]">{w.reason}</span>
                    <span className="block text-[12.5px] text-text-3">{w.issuedBy} · {formatDate(w.issuedAt)}</span>
                  </span>
                  <Badge tone={w.status === "Actif" ? "danger" : "neutral"}>{w.status}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Aucun mandat.</Empty>
          )}
        </Panel>

        <Panel title="Bracelets">
          {bracelets.length ? (
            <ul className="divide-y divide-line">
              {bracelets.map((b) => (
                <li key={b.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="tabular min-w-0 flex-1 text-[13.5px]">Du {formatDateTime(b.startedAt)} au {formatDateTime(b.endsAt)}</span>
                  <Badge tone={b.status === "Actif" ? "warn" : "neutral"}>{b.status}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Aucun bracelet.</Empty>
          )}
        </Panel>

        <Panel title="Convocations" icon={CalendarClock}>
          {d.summons.length ? (
            <ul className="divide-y divide-line">
              {d.summons.map((e) => (
                <li key={e.id}>
                  <Link href={`/police/registry/convocations/${e.id}`} className="row-link flex items-center gap-3 px-5 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px]">{e.reason}</span>
                      <span className="block text-[12.5px] text-text-3">{e.at ? formatDateTime(new Date(e.at).toISOString()) : "—"} · {e.place}</span>
                    </span>
                    <Badge tone={e.status === "Non présenté" ? "danger" : e.status === "Envoyée" ? "warn" : "neutral"}>{e.status}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Aucune convocation.</Empty>
          )}
        </Panel>

        <Panel title="Tickets routiers" icon={Receipt}>
          {d.tickets.length ? (
            <ul className="divide-y divide-line">
              {d.tickets.map((e) => {
                const ch = getCharge(e.charge ?? "");
                return (
                  <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px]">{ch?.label ?? e.charge}</span>
                      <span className="block text-[12.5px] text-text-3">{formatDate(e.createdAt)} · {e.place}{e.plate ? ` · ${e.plate}` : ""}</span>
                    </span>
                    <span className="tabular text-[13px] text-text-2">{ch ? `${ch.fine.toLocaleString("fr-FR")} $` : ""}</span>
                    <Badge tone={e.status === "À payer" ? "warn" : "neutral"}>{e.status}</Badge>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>Aucun ticket.</Empty>
          )}
        </Panel>

        <Panel title="Prison fédérale" icon={Landmark}>
          {d.prison.length ? (
            <ul className="divide-y divide-line">
              {d.prison.map((e) => {
                const end = prisonEnd(e);
                const status = e.status === "Incarcéré" && end <= d.now ? "Libéré" : e.status;
                return (
                  <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px]">{e.reason}</span>
                      <span className="tabular block text-[12.5px] text-text-3">{e.days} j · du {formatDate(e.createdAt)} au {formatDate(end)}{e.report ? ` · ${e.report}` : ""}</span>
                    </span>
                    <Badge tone={status === "Incarcéré" || status === "Évadé" ? "danger" : "neutral"}>{status}</Badge>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>Jamais incarcéré.</Empty>
          )}
        </Panel>
      </div>
    </div>
  );
}

function Assets({ d }: { d: CitizenData }) {
  const { vehicles, weapons } = d;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Véhicules">
        {vehicles.length ? (
          <ul className="divide-y divide-line">
            {vehicles.map((v) => (
              <li key={v.id} className="flex items-center gap-3 px-5 py-3">
                <span className="rounded border border-line-strong bg-raised px-2 py-0.5 font-mono text-[13px] tracking-wider">{v.plate}</span>
                <span className="min-w-0 flex-1 text-[13.5px] text-text-2">{v.model} · {v.color}</span>
                <Badge tone={v.status === "En règle" ? "ok" : v.status === "Fourrière" ? "neutral" : "danger"}>{v.status}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Aucun véhicule.</Empty>
        )}
      </Panel>
      <Panel title="Armes">
        {weapons.length ? (
          <ul className="divide-y divide-line">
            {weapons.map((w) => (
              <li key={w.id} className="flex items-center gap-3 px-5 py-3">
                <span className="font-mono text-[13px]">{w.serial}</span>
                <span className="min-w-0 flex-1 text-[13.5px] text-text-2">{w.model} · {w.category}</span>
                <Badge tone={w.status === "Déclarée" ? "ok" : "danger"}>{w.status}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Aucune arme.</Empty>
        )}
      </Panel>
    </div>
  );
}

function Statements({ d }: { d: CitizenData }) {
  const list = d.statements;
  return (
    <Panel title="Plaintes, dépositions et interrogatoires">
      {list.length ? (
        <ul className="divide-y divide-line">
          {list.map((s) => {
            return (
              <li key={s.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="accent">{s.kind}</Badge>
                  {s.role && <Badge>{s.role}</Badge>}
                  <span className="ml-auto text-[12.5px] text-text-3">
                    {formatDateTime(s.date)} · {d.dir.agentName(s.agentId)}
                  </span>
                </div>
                <p className="mt-2 max-w-[75ch] text-[13.5px] text-text-2">{s.summary}</p>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>Aucune déclaration.</Empty>
      )}
    </Panel>
  );
}

