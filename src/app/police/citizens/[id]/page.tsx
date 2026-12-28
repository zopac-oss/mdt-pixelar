import { PhotoPaste } from "./PhotoPaste";
import { CitizenActions } from "./CitizenActions";
import { FingerprintId } from "./FingerprintId";
import { FingerprintPhoto } from "./FingerprintPhoto";
import { HeldPicker } from "./HeldPicker";
import { prisonEnd, summonsStatus, type SimpleEntry } from "../../registry/simple";
import { braceletFields, warrantFields, prisonFields, reportOptions, statementFields, summonsFields, ticketFields, complaintAgainstFields } from "../../registry/specs";
import { citizenOptions } from "../../registry/options";
import { listSeizures } from "../../traffic/data";
import type { TdSeizure } from "../../traffic/model";
import Link from "next/link";
import { braceletCheck } from "../../registry/bracelets/checkin";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BadgeCheck, CalendarClock, MessageSquareWarning, Landmark, Receipt, Watch, Contact, FolderOpen, History, IdCard, NotebookPen, Printer, TriangleAlert, Send, Gavel, FileText, Siren, Stamp, House, Car, Crosshair, Warehouse, ScrollText, MessagesSquare } from "lucide-react";
import {
  ageAt,
  directory,
  formatDate,
  formatDateTime,
  fullName,
  getCharge,
  getCitizen,
  getFingerprint,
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
import { ImageZoom, ZoomArea } from "@/components/ImageZoom";
import { Pencil, Trash2 } from "lucide-react";
import { Badge, CategoryBadge, Empty, Field, Panel, StatusBadge, BackLink } from "@/components/ui";
import Loading from "../../loading";
import { cn } from "@/lib/cn";

const plainText = (v: string) =>
  v
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

const TABS = [
  { id: "identite", label: "Identité" },
  { id: "judiciaire", label: "Judiciaire" },
  { id: "biens", label: "Biens" },
  { id: "declarations", label: "Déclarations" },
  { id: "empreintes", label: "Empreintes" },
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

  const [allReports, allIncidents, allWarrants, allBracelets, allVehicles, allWeapons, allStatements, dir, now, me, allSummons, allTickets, allPrison, groups, allSeizures] = await Promise.all([
    listReports(), listIncidents(), listWarrants(), listBracelets(), listVehicles(), listWeapons(), listStatements(), directory(), nowIso(), getMe(),
    listSimple("summons"), listSimple("ticket"), listSimple("prison"), listGroups(), listSeizures(),
  ]);
  const prints = tab === "empreintes" ? await getFingerprint(c.id) : null;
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
    seizures: allSeizures.filter((z) => z.ownerId === c.id || z.driverId === c.id),
    statements: allStatements.filter((s) => s.citizenId === c.id),
    complaints: allStatements.filter((s) => s.kind === "Plainte" && (s.citizenId === c.id || s.accusedId === c.id)),
    summons: allSummons.filter((e) => e.citizen === c.id).map((e): SimpleEntry => ({ ...e, status: summonsStatus(e, now) })),
    tickets: allTickets.filter((e) => e.citizen === c.id),
    prison: allPrison.filter((e) => e.citizen === c.id),
    now,
    dir,
    self: c.id,
  };
  const jailed = data.prison.find((p) => p.status === "Incarcéré" && prisonEnd(p) > now);
  const braceleted = data.bracelets.find((b) => b.status === "Actif" && b.endsAt > now);
  const counts: Record<TabId, number> = {
    identite: 0,
    judiciaire: data.reports.length + data.warrants.length + data.incidents.length + data.summons.length + data.tickets.length + data.prison.length + data.complaints.length,
    biens: data.vehicles.length + data.weapons.length + data.seizures.length,
    declarations: data.statements.length,
    empreintes: 0,
  };

  return (
    <>
      <BackLink href="/police/citizens">Citoyens</BackLink>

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
      {c.deceased && (
        <div className="mb-4 flex items-center gap-3 rounded-[var(--radius-lg)] border border-line-strong bg-raised px-5 py-3 text-[14px]">
          <TriangleAlert aria-hidden className="size-5 shrink-0 text-text-2" />
          <span className="font-semibold">Décédé.</span>
        </div>
      )}
      {c.mostWanted && (
        <div className="mb-4 flex items-center gap-3 rounded-[var(--radius-lg)] border border-danger/30 bg-danger-soft px-5 py-3 text-[14px]">
          <TriangleAlert aria-hidden className="size-5 shrink-0 text-danger" />
          <span className="font-semibold">Most Wanted.</span>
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
          {tab === "biens" && <Assets d={data} citizen={c} />}
          {tab === "declarations" && <Statements d={data} />}
          {tab === "empreintes" && (
            <FingerprintPhoto id={c.id} name={fullName(c)} src={prints?.src} by={prints ? dir.agentName(prints.by) : undefined} at={prints ? formatDateTime(prints.at) : undefined} />
          )}
        </div>

        {/* Écran peu haut (tablette) : la colonne se cale par le bas, pour que tout reste atteignable en défilant */}
        <aside className="order-1 space-y-4 lg:sticky lg:order-2 lg:[@media(max-height:1039px)]:bottom-4 lg:[@media(max-height:1039px)]:self-end lg:[@media(min-height:1040px)]:top-[calc(var(--topbar-h)+8px)]">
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
              citizens={citizenOptions(dir).filter((o) => o.id !== c.id)}
              forms={{
                summons: summonsFields(c.id),
                ticket: ticketFields(c.id),
                complaint: statementFields("Plainte", c.id),
                complaintAgainst: complaintAgainstFields(c.id),
                deposition: statementFields("Déposition", c.id),
                bracelet: braceletFields(c.id, reportOptions(data.reports.filter((r) => r.status !== "Brouillon"))),
                prison: prisonFields(c.id, reportOptions(data.reports.filter((r) => r.status !== "Brouillon"))),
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
            <Link href={`/police/citizens/${c.id}/casier?discord=1`} className="btn btn-ghost h-10">
              <Send aria-hidden className="size-4" />
              Envoyer le casier sur Discord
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
          <HeldPicker id={c.id} place={c.held?.place} detail={c.held && `Signalé par ${dir.agentName(c.held.by)} le ${formatDateTime(c.held.at)}`} />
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
  /** Véhicules saisis par la Traffic Division (propriétaire ou conducteur). */
  seizures: TdSeizure[];
  statements: Statement[];
  /** Plaintes déposées par le citoyen ou à son encontre. */
  complaints: Statement[];
  summons: SimpleEntry[];
  tickets: SimpleEntry[];
  prison: SimpleEntry[];
  now: string;
  dir: Directory;
  self: string;
};

function Identity({ c, now, d }: { c: Citizen; now: string; d: CitizenData }) {
  const record = d.reports.filter(isOnRecord).slice(0, 5);
  const open = d.reports.filter((r) => !isOnRecord(r) && r.status !== "Brouillon");
  const wanted = d.warrants.filter((w) => w.status === "Actif");
  return (
    <div className="space-y-4">
      {wanted.length > 0 && (
        <Panel title="Recherché" icon={TriangleAlert} className="border-warn/40" action={<Badge tone="warn">{wanted.length} mandat{wanted.length > 1 ? "s" : ""} actif{wanted.length > 1 ? "s" : ""}</Badge>}>
          <ul className="divide-y divide-line px-5 pb-3">
            {wanted.map((w) => (
              <li key={w.id} className="py-2.5 text-[14px]">
                <span className="font-medium">{w.reason}</span>
                <span className="block text-[12.5px] text-text-3">Émis par {w.issuedBy} le {formatDateTime(w.issuedAt)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Panel title="Coordonnées" icon={Contact}>
        <dl className="grid gap-x-8 gap-y-4 px-5 pb-5 sm:grid-cols-2">
          {([
            ["Téléphone", c.phone],
            ["Date de naissance", c.birthDate ? `${formatDate(c.birthDate)} · ${ageAt(c.birthDate, now)} ans` : undefined],
            ["Adresse", c.address],
            ["Appartenance", c.affiliation],
            ...(c.fingerprintId ? [["Identifiant empreinte", c.fingerprintId] as const] : []),
          ] as const).map(([k, v]) => (
            <div key={k}>
              <dt className="text-[12.5px] text-text-3">{k}</dt>
              <dd className="tabular mt-0.5 text-[14.5px]">{v || <span className="text-text-3">Non renseigné</span>}</dd>
            </div>
          ))}
        </dl>
        {!c.fingerprintId && (
          <div className="px-5 pb-5">
            <FingerprintId key={c.id} citizenId={c.id} />
          </div>
        )}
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
  const { reports, warrants, bracelets, incidents, now } = d;
  const record = reports.filter(isOnRecord);

  const recordLines = record.flatMap((r) =>
    r.charges.flatMap((ch) => {
      const charge = getCharge(ch.code);
      return charge ? [{ report: r, charge, count: ch.count }] : [];
    }),
  );

  return (
    <div className="space-y-5">
      <Panel title="Casier judiciaire" icon={Gavel} action={<span className="text-[12.5px] text-text-3">Seuls les rapports jugés y figurent</span>}>
        {recordLines.length ? (
          <div className="@container/stack"><table className="@max-[520px]/stack:stacked w-full text-left text-[13.5px]">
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
                  <td data-label="Catégorie" className="py-3"><CategoryBadge category={l.charge.category} /></td>
                  <td data-label="Rapport" className="py-3"><Link href={`/police/registry/arrest-reports/${l.report.id}`} className="font-mono text-[12.5px] text-accent-ink hover:underline underline-offset-4">{l.report.number}</Link></td>
                  <td data-label="Date" className="tabular py-3 pr-5 text-right text-text-2">{formatDate(l.report.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : (
          <Empty>Casier vierge.</Empty>
        )}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Rapports d'arrestation" icon={FileText}>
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

        <Panel title="Incidents" icon={Siren}>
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

        <Panel title="Mandats" icon={Stamp}>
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

        <Panel title="Bracelets" icon={Watch}>
          {bracelets.length ? (
            <ul className="divide-y divide-line">
              {bracelets.map((b) => (
                <li key={b.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="tabular min-w-0 flex-1 text-[13.5px]">
                    Du {formatDateTime(b.startedAt)} au {formatDateTime(b.endsAt)}
                    {b.report && (() => {
                      const r = reports.find((x) => x.number === b.report);
                      return r ? <> · <Link href={`/police/registry/arrest-reports/${r.id}`} className="font-mono text-[12.5px] text-accent hover:underline">{b.report}</Link></> : <> · <span className="font-mono text-[12.5px]">{b.report}</span></>;
                    })()}
                  </span>
                  {b.status === "Actif" && b.endsAt > now ? (
                    <Badge tone={braceletCheck(b, now).tone}>{braceletCheck(b, now).label}</Badge>
                  ) : (
                    <Badge tone="neutral">Terminé</Badge>
                  )}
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
                    <Badge tone={e.status === "Non présenté" ? "danger" : e.status === "Passée" ? "warn" : e.status === "Honorée" ? "ok" : "neutral"}>{e.status}</Badge>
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

        <Panel title="Plaintes" icon={MessageSquareWarning}>
          {d.complaints.length ? (
            <ul className="divide-y divide-line">
              {d.complaints.map((s) => {
                const filed = s.citizenId === d.self;
                const other = filed ? s.accusedId : s.citizenId;
                return (
                  <li key={s.id}>
                    <Link href={`/police/registry/statements/${s.id}/imprimer?retour=${encodeURIComponent(`/police/citizens/${d.self}?tab=judiciaire`)}`} className="row-link flex items-center gap-3 px-5 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px]">{plainText(s.summary)}</span>
                        <span className="block truncate text-[12.5px] text-text-3">
                          {formatDate(s.date)} · {filed ? (other ? `Contre ${d.dir.citizenName(other)}` : "Mis en cause non désigné") : `Par ${d.dir.citizenName(s.citizenId)}`}
                        </span>
                      </span>
                      <Badge tone={filed ? "neutral" : "warn"}>{filed ? "Déposée" : "À son encontre"}</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>Aucune plainte.</Empty>
          )}
        </Panel>
      </div>
    </div>
  );
}

function Assets({ d, citizen }: { d: CitizenData; citizen: Citizen }) {
  const { vehicles, weapons, seizures } = d;
  const homes = citizen.homes ?? [];
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Lieux d'habitation" icon={House} className="lg:col-span-2" action={<span className="tabular text-[12.5px] text-text-3">{homes.length}</span>}>
        {homes.length ? (
          <ul className="divide-y divide-line">
            {homes.map((h) => (
              <li key={h.id} className="flex items-center gap-3 px-5 py-3">
                <span className="min-w-0 flex-1 text-[13.5px]">{h.address}</span>
                <Badge tone={h.kind === "Achat" ? "ok" : "accent"}>{h.kind}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Aucun lieu d&apos;habitation. Ils se saisissent en modifiant le recensement.</Empty>
        )}
      </Panel>
      <Panel title="Véhicules" icon={Car}>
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
      <Panel title="Armes" icon={Crosshair}>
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
      {seizures.length > 0 && (
        <Panel title="Véhicules saisis" icon={Warehouse} className="lg:col-span-2" action={<Link href="/police/traffic/saisies" className="text-[13px] text-accent hover:underline">Saisies</Link>}>
          <ul className="divide-y divide-line">
            {seizures.map((z) => (
              <li key={z.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <span className="rounded border border-line-strong bg-raised px-2 py-0.5 font-mono text-[13px] tracking-wider">{z.plate}</span>
                <span className="min-w-0 flex-1 text-[13.5px] text-text-2">
                  {[z.model, z.color].filter(Boolean).join(" · ")} · {z.reason}
                  <span className="block text-[12px] text-text-3">
                    {z.driverId === citizen.id && z.ownerId !== citizen.id ? "Conducteur · " : ""}Saisi le {formatDateTime(z.createdAt)} · {z.place}
                  </span>
                </span>
                <Badge tone={z.ended ? "neutral" : "danger"}>{z.ended ? z.ended.outcome : "En fourrière"}</Badge>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

function Statements({ d }: { d: CitizenData }) {
  return (
    <div className="grid gap-5">
      {(["Plainte", "Déposition", "Interrogatoire"] as const).map((k) => (
        <StatementPanel key={k} d={d} kind={k} />
      ))}
    </div>
  );
}

function StatementPanel({ d, kind }: { d: CitizenData; kind: "Plainte" | "Déposition" | "Interrogatoire" }) {
  const list = d.statements.filter((s) => s.kind === kind);
  const title = { Plainte: "Plaintes", "Déposition": "Dépositions", Interrogatoire: "Interrogatoires" }[kind];
  const icon = { Plainte: MessageSquareWarning, "Déposition": ScrollText, Interrogatoire: MessagesSquare }[kind];
  return (
    <Panel title={title} icon={icon} action={<span className="tabular text-[12.5px] text-text-3">{list.length}</span>}>
      {list.length ? (
        <ul className="divide-y divide-line">
          {list.map((s) => {
            return (
              <li key={s.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  {s.role && <Badge>{s.role}</Badge>}
                  {s.qa && <Badge tone="accent">Questions / réponses</Badge>}
                  <span className="ml-auto text-[12.5px] text-text-3">
                    {formatDateTime(s.date)} · {d.dir.agentName(s.agentId)}
                  </span>
                </div>
                <p className="mt-2 line-clamp-4 max-w-[75ch] text-[13.5px] whitespace-pre-line text-text-2">{plainText(s.summary)}</p>
                {!!s.photos?.length && (
                  <ZoomArea className="mt-3 max-w-xl">
                    <ul className="grid max-w-md grid-cols-4 gap-2">
                      {s.photos.map((p, i) => (
                        <li key={i} className="overflow-hidden rounded-md border border-line">
                          <ImageZoom src={p} alt={`Photo ${i + 1} · ${s.kind}`} className="aspect-square w-full object-cover" />
                        </li>
                      ))}
                    </ul>
                  </ZoomArea>
                )}
                <Link href={`/police/registry/statements/${s.id}/imprimer`} className="mt-2 inline-block text-[12.5px] text-accent-ink hover:underline">Ouvrir le document</Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>{kind === "Plainte" ? "Aucune plainte." : kind === "Déposition" ? "Aucune déposition." : "Aucun interrogatoire."}</Empty>
      )}
    </Panel>
  );
}