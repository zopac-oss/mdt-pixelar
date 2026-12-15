import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Phone, Briefcase, Cake } from "lucide-react";
import {
  ageAt,
  braceletsForCitizen,
  criminalRecord,
  DEMO_NOW,
  formatDate,
  formatDateTime,
  fullName,
  getAgent,
  getCharge,
  getCitizen,
  incidentsForCitizen,
  reportsForCitizen,
  statementsForCitizen,
  vehiclesForCitizen,
  warrantsForCitizen,
  weaponsForCitizen,
  type Citizen,
} from "@/lib/data";
import { Avatar, Badge, CategoryBadge, Empty, Field, Panel, StatusBadge } from "@/components/ui";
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
  const c = getCitizen((await params).id);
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
  const c = getCitizen(id);
  if (!c) notFound();
  const tab: TabId = TABS.some((t) => t.id === sp.tab) ? (sp.tab as TabId) : "identite";

  const warrants = warrantsForCitizen(c.id).filter((w) => w.status === "Actif");
  const counts: Record<TabId, number> = {
    identite: 0,
    judiciaire: reportsForCitizen(c.id).length + warrantsForCitizen(c.id).length + incidentsForCitizen(c.id).length,
    biens: vehiclesForCitizen(c.id).length + weaponsForCitizen(c.id).length,
    declarations: statementsForCitizen(c.id).length,
  };

  return (
    <>
      <Link href="/police/citizens" className="mb-3 inline-flex text-[13px] text-text-3 transition-colors hover:text-text-2">
        ← Citoyens
      </Link>

      <header className="mb-5 flex flex-wrap items-center gap-5">
        <Avatar name={fullName(c)} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">{fullName(c)}</h1>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-text-2">
            <span className="inline-flex items-center gap-1.5"><Cake aria-hidden className="size-4 text-text-3" />{formatDate(c.birthDate)} · {ageAt(c.birthDate, DEMO_NOW)} ans</span>
            {c.phone && <span className="tabular inline-flex items-center gap-1.5"><Phone aria-hidden className="size-4 text-text-3" />{c.phone}</span>}
            {c.job && <span className="inline-flex items-center gap-1.5"><Briefcase aria-hidden className="size-4 text-text-3" />{c.job}</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {warrants.length > 0 && <Badge tone="danger">Mandat actif</Badge>}
          {c.dangerous && <Badge tone="warn">Individu dangereux</Badge>}
        </div>
      </header>

      {warrants.map((w) => (
        <div key={w.id} className="mb-5 flex items-start gap-3 rounded-[var(--radius)] border border-danger/30 bg-danger-soft px-4 py-3">
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-danger" />
          <p className="text-[13.5px]">
            <span className="font-semibold">Mandat d&apos;arrêt actif</span> · {w.reason}
            <span className="block text-[12.5px] text-text-2">Émis par {w.issuedBy} le {formatDateTime(w.issuedAt)}</span>
          </p>
        </div>
      ))}

      <nav aria-label="Sections du dossier" className="mb-5 flex gap-1 border-b border-line">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/police/citizens/${c.id}?tab=${t.id}`}
            scroll={false}
            replace
            aria-current={tab === t.id ? "page" : undefined}
            className={cn(
              "-mb-px flex h-10 items-center gap-2 border-b-2 px-3.5 text-[13.5px] transition-colors duration-150",
              tab === t.id ? "border-accent font-medium text-text" : "border-transparent text-text-2 hover:text-text",
            )}
          >
            {t.label}
            {counts[t.id] > 0 && (
              <span className="tabular rounded bg-raised px-1.5 text-[11.5px] text-text-2">{counts[t.id]}</span>
            )}
          </Link>
        ))}
      </nav>

      {tab === "identite" && <Identity c={c} />}
      {tab === "judiciaire" && <Judicial c={c} />}
      {tab === "biens" && <Assets c={c} />}
      {tab === "declarations" && <Statements c={c} />}
    </>
  );
}

function Identity({ c }: { c: Citizen }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Fiche">
        <dl className="divide-y divide-line px-5">
          <Field label="Nom">{c.lastName}</Field>
          <Field label="Prénom">{c.firstName}</Field>
          <Field label="Sexe">{c.sex}</Field>
          <Field label="Date de naissance">{formatDate(c.birthDate)}</Field>
          <Field label="Taille">{c.height ? `${c.height} cm` : undefined}</Field>
          <Field label="Poids">{c.weight ? `${c.weight} kg` : undefined}</Field>
          <Field label="Téléphone">{c.phone}</Field>
          <Field label="Emploi">{c.job}</Field>
        </dl>
      </Panel>
      <div className="space-y-5">
        <Panel title="Licences">
          {c.licenses.length ? (
            <ul className="divide-y divide-line">
              {c.licenses.map((l) => (
                <li key={l.label} className="flex items-center justify-between px-5 py-3 text-[13.5px]">
                  {l.label}
                  {l.valid ? <Badge tone="ok">Valide</Badge> : <Badge tone="danger">Suspendue</Badge>}
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Aucune licence.</Empty>
          )}
        </Panel>
        <Panel title="Notes">
          <p className="px-5 py-4 text-[13.5px] whitespace-pre-line text-text-2">
            {c.notes ?? <span className="text-text-3">Aucune note sur ce citoyen.</span>}
          </p>
        </Panel>
      </div>
    </div>
  );
}

function Judicial({ c }: { c: Citizen }) {
  const record = criminalRecord(c.id);
  const reports = reportsForCitizen(c.id);
  const warrants = warrantsForCitizen(c.id);
  const bracelets = braceletsForCitizen(c.id);
  const incidents = incidentsForCitizen(c.id);

  const recordLines = record.flatMap((r) =>
    r.charges.map((ch) => ({ report: r, charge: getCharge(ch.code)!, count: ch.count })),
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
      </div>
    </div>
  );
}

function Assets({ c }: { c: Citizen }) {
  const vehicles = vehiclesForCitizen(c.id);
  const weapons = weaponsForCitizen(c.id);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Véhicules">
        {vehicles.length ? (
          <ul className="divide-y divide-line">
            {vehicles.map((v) => (
              <li key={v.plate} className="flex items-center gap-3 px-5 py-3">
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
              <li key={w.serial} className="flex items-center gap-3 px-5 py-3">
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

function Statements({ c }: { c: Citizen }) {
  const list = statementsForCitizen(c.id);
  return (
    <Panel title="Plaintes, dépositions et interrogatoires">
      {list.length ? (
        <ul className="divide-y divide-line">
          {list.map((s) => {
            const agent = getAgent(s.agentId);
            return (
              <li key={s.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="accent">{s.kind}</Badge>
                  {s.role && <Badge>{s.role}</Badge>}
                  <span className="ml-auto text-[12.5px] text-text-3">
                    {formatDateTime(s.date)} · {agent ? fullName(agent) : "—"}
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

