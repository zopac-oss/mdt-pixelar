import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, Car, FileSignature, StickyNote, UserRound, Users, X } from "lucide-react";
import { directory, fullName, listVehicles } from "@/lib/data";
import { formatDate } from "@/lib/data/format";
import { get, list } from "@/lib/store";
import { Avatar, Badge, BackLink, Empty, Panel } from "@/components/ui";
import { Tabs } from "@/components/Tabs";
import { ConfirmAction } from "@/components/ConfirmAction";
import { isHighRank, requireMe } from "@/lib/me";
import { can, gradeDefault } from "@/lib/service";
import { listBoots, listInfractions } from "@/app/police/traffic/data";
import { normPlate } from "@/app/police/traffic/model";
import type { BizContract } from "@/app/police/division-doj/contrats/model";
import { CitizenLink, Plate } from "../../_cells";
import { StatusSelect } from "../../EntryForm";
import { RowDelete } from "../../RowDelete";
import { citizenOptions } from "../../options";
import { SECTORS, SIMPLE, type SimpleEntry } from "../../simple";
import { AddEmployee, AddVehicle, EditCompany } from "../CompanyForms";
import { deleteCompany, removeEmployee, unlinkCompanyVehicle } from "../actions";
import { COMPANY_PAGE, staffOf, type CompanyEmployee } from "../types";

export const metadata: Metadata = { title: "Dossier d'entreprise" };

const STATUS = SIMPLE.company.statuses;
const VEHICLE_STATUS = ["En règle", "Volé", "Recherché", "Fourrière"];
const tone = (s: string) => (s === "Fermée" ? "neutral" : s === "Sous surveillance" ? "warn" : "ok");
const vTone = (s: string) => (s === "En règle" ? "ok" : s === "Fourrière" ? "neutral" : "danger");
const unlink = "grid size-8 shrink-0 place-items-center rounded-md text-[12.5px] text-text-3 hover:bg-danger-soft hover:text-danger";

export default async function CompanyPage({ params }: PageProps<"/police/registry/companies/[id]">) {
  const { id } = await params;
  const [c, me] = await Promise.all([get<SimpleEntry>("company", id), requireMe()]);
  if (!c) notFound();
  const [dir, vehicles, staff, contracts, boots, infractions, canEdit, canDelete] = await Promise.all([
    directory(),
    listVehicles(),
    list<CompanyEmployee>("company-employee"),
    list<BizContract>("biz-contract"),
    listBoots(),
    listInfractions(),
    can(me, COMPANY_PAGE, "edit", gradeDefault(me.grade, "edit")),
    can(me, COMPANY_PAGE, "admin", isHighRank(me)),
  ]);
  const name = c.name ?? "Entreprise";
  const citizens = citizenOptions(dir);

  const { mine, byContract, declared, ownContracts, headcount } = staffOf(c, staff, contracts, dir.citizens);

  // Véhicules : la flotte de l'entreprise, puis ceux du gérant pour mémoire
  const fleet = vehicles.filter((v) => v.companyId === id);
  const manager = c.citizen ? vehicles.filter((v) => v.ownerId === c.citizen && v.companyId !== id) : [];
  const known = vehicles.filter((v) => !v.companyId).map((v) => ({ plate: v.plate, label: `${v.model}${v.ownerId ? ` · ${dir.citizenName(v.ownerId)}` : ""}` }));
  const booted = new Set(boots.filter((b) => !b.removed).map((b) => b.plate));
  const fines = (plate: string) => infractions.filter((i) => i.plate === normPlate(plate)).length;

  const person = (cid: string, extra?: React.ReactNode, action?: React.ReactNode, key?: string) => {
    const x = dir.citizen(cid);
    return (
      <li key={key ?? cid} className="flex min-h-14 items-center gap-3 px-4 py-2">
        <Avatar name={x ? fullName(x) : "Citoyen supprimé"} photo={x?.photo} size={34} />
        <div className="min-w-0 flex-1">
          {x ? <Link href={`/police/citizens/${cid}`} className="block truncate text-[13.5px] font-medium hover:underline">{fullName(x)}</Link> : <span className="text-[13.5px] text-text-3">Citoyen supprimé</span>}
          <div className="flex flex-wrap items-center gap-x-2 text-[12.5px] text-text-3">{extra}</div>
        </div>
        {action}
      </li>
    );
  };

  const employees = (
    <div className="space-y-4">
      <Panel title="Employés" icon={Users} action={canEdit && <AddEmployee companyId={id} citizens={citizens.filter((x) => !mine.some((e) => e.citizenId === x.id))} />}>
        {mine.length + byContract.length ? (
          <ul className="mx-5 mb-5 divide-y divide-line rounded-[var(--radius)] border border-line">
            {mine.map((e) =>
              person(
                e.citizenId,
                <>
                  <span className="text-text-2">{e.role || "Poste non précisé"}</span>
                  {e.since && <span className="tabular">depuis le {formatDate(e.since)}</span>}
                  {e.note && <span className="truncate">· {e.note}</span>}
                </>,
                canEdit && (
                  <ConfirmAction action={removeEmployee.bind(null, id, e.id)} ask="Retirer cet employé ?" label="Retirer de l'entreprise" className={unlink}>
                    <X aria-hidden className="size-4" />
                  </ConfirmAction>
                ),
                e.id,
              ),
            )}
            {byContract.map((k) =>
              person(
                k.employeeCitizenId!,
                <>
                  <span className="text-text-2">{k.position}</span>
                  <span className="tabular">depuis le {formatDate(k.start)}</span>
                  <Badge tone="doj">Contrat {k.number}</Badge>
                </>,
                undefined,
                k.id,
              ),
            )}
          </ul>
        ) : (
          <div className="px-5 pb-5"><Empty>Aucun employé enregistré.</Empty></div>
        )}
      </Panel>
      {declared.length > 0 && (
        <Panel title="Emploi déclaré sur la fiche citoyen" icon={UserRound}>
          <p className="-mt-1 px-5 pb-3 text-[12.5px] text-text-3">Ces citoyens indiquent « {name} » comme emploi sur leur fiche.</p>
          <ul className="mx-5 mb-5 divide-y divide-line rounded-[var(--radius)] border border-line">
            {declared.map((x) => person(x.id, <span>{x.job}</span>))}
          </ul>
        </Panel>
      )}
    </div>
  );

  const vehicleRow = (v: (typeof vehicles)[number], fleetRow: boolean) => (
    <tr key={v.id} className="border-t border-line">
      <td className="py-2.5 pl-5"><Plate>{v.plate}</Plate></td>
      <td className="py-2.5 text-[13.5px]">{v.model}</td>
      <td className="py-2.5 text-[13.5px] text-text-2">{v.color}</td>
      {fleetRow && <td className="py-2.5 text-[13.5px]"><CitizenLink id={v.driverId} name={v.driverId ? dir.citizenName(v.driverId) : undefined} /></td>}
      <td className="py-2.5">
        <span className="flex flex-wrap gap-1.5">
          {booted.has(normPlate(v.plate)) && <Badge tone="danger">Sabot posé</Badge>}
          {fines(v.plate) > 0 && <Badge tone="warn">{fines(v.plate)} infraction{fines(v.plate) > 1 ? "s" : ""}</Badge>}
          {!booted.has(normPlate(v.plate)) && !fines(v.plate) && <span className="text-text-3">—</span>}
        </span>
      </td>
      <td className="py-2.5 text-right">{canEdit ? <StatusSelect kind="vehicle" id={v.id} status={v.status} options={VEHICLE_STATUS} /> : <Badge tone={vTone(v.status)}>{v.status}</Badge>}</td>
      <td className="w-12 py-2.5 pr-3 text-right">
        {fleetRow && canEdit && (
          <ConfirmAction action={unlinkCompanyVehicle.bind(null, id, v.id)} ask={`Retirer ${v.plate} de la flotte ? Il reste au registre des véhicules.`} label="Retirer de la flotte" className={unlink}>
            <X aria-hidden className="size-4" />
          </ConfirmAction>
        )}
      </td>
    </tr>
  );
  const head = (cols: string[]) => (
    <thead>
      <tr className="text-left text-[11.5px] font-medium tracking-wide text-text-3 uppercase">
        {cols.map((h, i) => <th key={i} className={`pb-2 font-medium ${i === 0 ? "pl-5" : ""} ${h === "Statut" ? "text-right" : ""}`}>{h}</th>)}
      </tr>
    </thead>
  );
  const vehiclesTab = (
    <div className="space-y-4">
      <Panel title="Véhicules de l'entreprise" icon={Car} action={canEdit && <AddVehicle companyId={id} citizens={citizens} known={known} statuses={VEHICLE_STATUS} />}>
        {fleet.length ? (
          <div className="overflow-x-auto pb-2">
            <table className="w-full min-w-[640px]">
              {head(["Plaque", "Modèle", "Couleur", "Conducteur attitré", "Traffic", "Statut", ""])}
              <tbody>{fleet.map((v) => vehicleRow(v, true))}</tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 pb-5"><Empty>Aucun véhicule dans la flotte.</Empty></div>
        )}
      </Panel>
      {manager.length > 0 && (
        <Panel title="Véhicules personnels du gérant">
          <div className="overflow-x-auto pb-2">
            <table className="w-full min-w-[560px]">
              {head(["Plaque", "Modèle", "Couleur", "Traffic", "Statut", ""])}
              <tbody>{manager.map((v) => vehicleRow(v, false))}</tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );

  const contractsTab = (
    <Panel title="Contrats de travail (DOJ)" icon={FileSignature}>
      {ownContracts.length ? (
        <ul className="mx-5 mb-5 divide-y divide-line rounded-[var(--radius)] border border-line">
          {ownContracts.map((k) => (
            <li key={k.id}>
              <Link href={`/police/division-doj/contrats/${k.id}`} className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 hover:bg-hover">
                <span className="ident text-[12.5px] text-text-3">{k.number}</span>
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{k.employee} · {k.position}</span>
                <span className="text-[12.5px] text-text-3 tabular">{k.kind} · depuis le {formatDate(k.start)}</span>
                <Badge tone={k.status === "Actif" ? "ok" : "neutral"}>{k.status}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="px-5 pb-5"><Empty>Aucun contrat rédigé par le DOJ pour cette entreprise.</Empty></div>
      )}
    </Panel>
  );

  const info: [string, React.ReactNode][] = [
    ["Gérant", <CitizenLink key="g" id={c.citizen} name={c.citizen ? dir.citizenName(c.citizen) : undefined} />],
    ["Secteur", c.sector ?? "—"],
    ["Quartier", c.district ?? <span className="text-text-3">—</span>],
    ["Téléphone", <span key="p" className="ident">{c.phone ?? "—"}</span>],
    ["Employés", <span key="e" className="tabular">{headcount}</span>],
    ["Véhicules", <span key="v" className="tabular">{fleet.length}</span>],
  ];

  return (
    <div>
      <BackLink href={COMPANY_PAGE}>Registre des entreprises</BackLink>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex min-w-0 flex-wrap items-center gap-2.5 text-[24px] font-semibold tracking-tight">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-line-strong bg-raised text-text-2"><Building2 aria-hidden className="size-4.5" /></span>
          <span className="min-w-0 truncate">{name}</span>
          <Badge tone={tone(c.status)}>{c.status}</Badge>
        </h1>
        <div className="flex items-center gap-2">
          {canEdit && <StatusSelect kind="company" id={c.id} status={c.status} options={STATUS} />}
          {canEdit && (
            <EditCompany
              id={id}
              sectors={SECTORS}
              citizens={citizens}
              values={{ name, sector: c.sector ?? "", district: c.district ?? "", citizen: c.citizen ?? "", phone: c.phone ?? "", note: c.note ?? "" }}
            />
          )}
          {canDelete && <RowDelete action={deleteCompany.bind(null, id)} label={`l’entreprise ${name}`} />}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Informations">
            <dl className="divide-y divide-line px-5 pb-3">
              {info.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                  <dt className="text-text-3">{k}</dt>
                  <dd className="min-w-0 truncate text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          {c.note && (
            <Panel title="Note" icon={StickyNote}>
              <p className="px-5 pb-5 text-[13.5px] leading-relaxed whitespace-pre-line text-text-2">{c.note}</p>
            </Panel>
          )}
          <p className="px-1 text-[12px] text-text-3">Créée le {formatDate(c.createdAt)} par {c.createdBy}</p>
        </div>
        <Tabs
          tabs={[
            { id: "staff", label: "Employés", count: headcount, content: employees },
            { id: "fleet", label: "Véhicules", count: fleet.length, content: vehiclesTab },
            { id: "contracts", label: "Contrats", count: ownContracts.length, content: contractsTab },
          ]}
        />
      </div>
    </div>
  );
}
