import type { Metadata } from "next";
import Link from "next/link";
import { directory, formatDateTime, listReports, type Directory } from "@/lib/data";
import type { ArrestReport } from "@/lib/data/types";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Input, Select, Textarea } from "@/components/form";
import { CitizenCombo } from "@/components/CitizenCombo";
import { DataTable } from "@/components/DataTable";
import { Tabs } from "@/components/Tabs";
import { PhotoInput } from "@/components/PhotoInput";
import { ImageZoom, ZoomArea } from "@/components/ImageZoom";
import { commands, requireMe } from "@/lib/me";
import { CitizenLink, Plate } from "../../registry/_cells";
import { citizenOptions } from "../../registry/options";
import { RowDelete } from "../../registry/RowDelete";
import { deleteSeizure, endSeizure, seizeVehicle } from "../actions";
import { listSeizures } from "../data";
import { SEIZURE_DURATIONS, SEIZURE_ENDS, SEIZURE_REASONS, type TdSeizure } from "../model";
import { PlateList } from "../Plates";

export const metadata: Metadata = { title: "Saisies de véhicules" };

type Dir = Directory;

/** Propriétaire ou conducteur : lien vers la fiche citoyen, ou nom écrit. */
function Person({ id, name, dir }: { id?: string; name?: string; dir: Dir }) {
  if (id && dir.citizen(id)) return <CitizenLink id={id} name={dir.citizenName(id)} />;
  return name ? <span>{name}</span> : <span className="text-text-3">—</span>;
}

function Facts({ z, dir, report }: { z: TdSeizure; dir: Dir; report?: ArrestReport }) {
  const rows: [string, React.ReactNode][] = [
    ["Propriétaire", <Person key="o" id={z.ownerId} name={z.ownerName} dir={dir} />],
    ...(z.driverId || z.driverName ? [["Conducteur", <Person key="d" id={z.driverId} name={z.driverName} dir={dir} />] as [string, React.ReactNode]] : []),
    ["Lieu de la saisie", z.place],
    ["Gardé à", z.pound ?? "—"],
    ["Durée", z.duration ?? "—"],
    ...(report
      ? [["Rapport", <Link key="r" href={`/police/registry/arrest-reports/${report.id}`} className="font-mono text-accent-ink underline-offset-4 hover:underline">{report.number}</Link>] as [string, React.ReactNode]]
      : z.reference
        ? [["Rapport / ticket", <span key="r" className="font-mono">{z.reference}</span>] as [string, React.ReactNode]]
        : []),
    ["Saisi par", `${z.by} · ${formatDateTime(z.createdAt)}`],
  ];
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[13px]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-text-3">{k}</dt>
          <dd className="min-w-0 break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function SeizuresPage() {
  const [seizures, dir, me, reports] = await Promise.all([listSeizures(), directory(), requireMe(), listReports()]);
  const reportById = new Map(reports.map((r) => [r.id, r]));
  const reportOptions = reports.map((r) => ({
    value: r.id,
    label: [r.number, r.citizenIds.map((id) => (dir.citizen(id) ? dir.citizenName(id) : "")).filter(Boolean).join(", "), formatDateTime(r.createdAt)].filter(Boolean).join(" · "),
  }));
  const canDelete = commands(me, "Traffic Division");
  const people = citizenOptions(dir);
  const active = seizures.filter((z) => !z.ended);
  const history = seizures.filter((z) => z.ended);
  const nameOf = (id?: string, name?: string) => (id && dir.citizen(id) ? dir.citizenName(id) : name ?? "");

  const current = active.length ? (
    <ZoomArea>
      <ul className="grid gap-4 xl:grid-cols-2">
        {active.map((z) => (
          <li key={z.id} className="card flex flex-col gap-3 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <Plate>{z.plate}</Plate>
              <span className="min-w-[min(100%,10rem)] flex-1 truncate text-[14px] font-medium">{[z.model, z.color].filter(Boolean).join(" · ")}</span>
              <Badge tone="danger">{z.reason}</Badge>
              {canDelete && <RowDelete action={deleteSeizure.bind(null, z.id)} label={`la saisie de ${z.plate}`} />}
            </div>
            <Facts z={z} dir={dir} report={z.reportId ? reportById.get(z.reportId) : undefined} />
            {z.details && <p className="whitespace-pre-line text-[13px] text-text-2">{z.details}</p>}
            {(z.photos?.length ?? 0) > 0 && (
              <span className="flex flex-wrap gap-1.5">
                {z.photos!.map((src, n) => (
                  <span key={n} className="block size-24 overflow-hidden rounded-md">
                    <ImageZoom src={src} alt={`Photo ${n + 1} du véhicule ${z.plate}`} className="size-24 object-cover" />
                  </span>
                ))}
              </span>
            )}
            <ActionForm
              action={endSeizure}
              className="mt-auto border-t border-line pt-3"
              footer={<button type="submit" className="btn btn-ghost h-10">Sortir de fourrière</button>}
            >
              <input type="hidden" name="id" value={z.id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Select label="Sortie" name="outcome" required options={[...SEIZURE_ENDS]} defaultValue="Restitué" />
                <Input label="Remarque" name="note" placeholder="Ex. Rendu au propriétaire" />
              </div>
              <label className="mt-3 flex items-center gap-2 text-[13px] text-text-2">
                <input type="checkbox" name="paid" className="size-4 accent-[var(--color-accent)]" />
                Frais de fourrière payés
              </label>
            </ActionForm>
          </li>
        ))}
      </ul>
    </ZoomArea>
  ) : (
    <div className="card"><Empty>Aucun véhicule en fourrière.</Empty></div>
  );

  const form = (
    <div className="card">
      <ActionForm action={seizeVehicle} submit="Enregistrer la saisie" reset className="space-y-4 p-5">
        <p className="text-[13px] text-text-2">
          Si la plaque est au registre, le modèle, la couleur et le propriétaire sont repris tout seuls (laisser vide) et le véhicule passe en « Fourrière ».
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          <Input label="Plaque" name="plate" required list="td-plates" placeholder="Ex. 12ABC345" maxLength={9} autoComplete="off" className="font-mono uppercase" />
          <Input label="Modèle" name="model" placeholder="Ex. Sultan RS" />
          <Input label="Couleur" name="color" placeholder="Ex. Noir mat" />
        </div>
        <PlateList />
        <div className="grid gap-4 md:grid-cols-2">
          <CitizenCombo label="Propriétaire (nom et prénom)" name="ownerId" freeName="ownerName" citizens={people} placeholder="Tapez le nom du propriétaire…" emptyText="Non recensé : le nom écrit sera gardé." />
          <CitizenCombo label="Conducteur, si différent" name="driverId" freeName="driverName" citizens={people} placeholder="Tapez le nom du conducteur…" emptyText="Non recensé : le nom écrit sera gardé." />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Select label="Motif de la saisie" name="reason" required options={SEIZURE_REASONS} />
          <Input label="Lieu de la saisie" name="place" required placeholder="Ex. Route 68, Sandy Shores" />
          <Input label="Gardé à" name="pound" placeholder="Ex. Fourrière de Davis" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Select label="Durée de la saisie" name="duration" options={SEIZURE_DURATIONS} allowEmpty />
          <Select label="Rapport d'arrestation lié" name="reportId" options={reportOptions} allowEmpty placeholder={reportOptions.length ? "Aucun" : "Aucun rapport enregistré"} />
        </div>
        <Textarea label="Pourquoi le véhicule est saisi" name="details" placeholder="Circonstances, état du véhicule, objets trouvés à bord…" />
        <PhotoInput />
      </ActionForm>
    </div>
  );

  const past = (
    <DataTable
      searchPlaceholder="Plaque, modèle, nom ou motif"
      filters={[...SEIZURE_ENDS]}
      columns={[{ label: "Plaque" }, { label: "Véhicule" }, { label: "Propriétaire" }, { label: "Motif" }, { label: "Saisi" }, { label: "Sortie" }, { label: "Frais", align: "right" }, ...(canDelete ? [{ label: "", className: "w-10" }] : [])]}
      rows={history.map((z) => ({
        id: z.id,
        filter: z.ended!.outcome,
        search: `${z.plate} ${z.model ?? ""} ${z.color ?? ""} ${nameOf(z.ownerId, z.ownerName)} ${nameOf(z.driverId, z.driverName)} ${z.reason} ${z.place}`,
        cells: [
          <Plate key="p">{z.plate}</Plate>,
          <span key="v" className="text-[13px]">{[z.model, z.color].filter(Boolean).join(" · ") || "—"}</span>,
          <Person key="o" id={z.ownerId} name={z.ownerName} dir={dir} />,
          <span key="m" className="text-[13px] text-text-2" title={z.details}>{z.reason}</span>,
          <span key="a" className="text-[12.5px] text-text-3">{formatDateTime(z.createdAt)}<br />{z.place}</span>,
          <span key="e" className="text-[12.5px] text-text-3"><span className="text-text">{z.ended!.outcome}</span> · {formatDateTime(z.ended!.at)}<br />{z.ended!.by}</span>,
          <span key="f" className={z.ended!.paid ? "text-ok" : "text-text-3"}>{z.ended!.paid ? "Payés" : "Non payés"}</span>,
          ...(canDelete ? [<RowDelete key="x" action={deleteSeizure.bind(null, z.id)} label={`la saisie de ${z.plate}`} />] : []),
        ],
      }))}
      empty="Aucune saisie terminée."
    />
  );

  return (
    <>
      <PageHeader title="Saisies de véhicules" description="Véhicules mis en fourrière : propriétaire, véhicule, plaque, motif et lieu, puis leur sortie. Le registre des véhicules et la fiche du citoyen l'affichent." />
      <Tabs
        tabs={[
          { id: "fourriere", label: "En fourrière", count: active.length, content: current },
          { id: "nouvelle", label: "Nouvelle saisie", content: form },
          { id: "historique", label: "Historique", count: history.length, content: past },
        ]}
      />
    </>
  );
}
