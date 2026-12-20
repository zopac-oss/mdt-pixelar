import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { directory, formatDateTime, getCharge, listGroups, listIncidents, listSimple, listVehicles } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { commands, requireMe } from "@/lib/me";
import { CitizenLink, Plate } from "../../../registry/_cells";
import { AutoSubmitSelect } from "../../../academy/AutoSubmit";
import { RowDelete } from "../../../registry/RowDelete";
import { deleteTdReport, setReportStatus } from "../../actions";
import { listBoots, listSeizures, listTdReports } from "../../data";
import { normPlate, REPORT_STATUS } from "../../model";
import Loading from "../../../loading";

export async function generateMetadata({ params }: PageProps<"/police/traffic/signalement/[plate]">) {
  const { plate } = await params;
  return { title: `Dossier ${normPlate(decodeURIComponent(plate))}` };
}

export default function VehicleFilePage({ params }: PageProps<"/police/traffic/signalement/[plate]">) {
  return (
    <Suspense fallback={<Loading />}>
      <VehicleFile params={params} />
    </Suspense>
  );
}

const Line = ({ children }: { children: React.ReactNode }) => <li className="flex flex-wrap items-center gap-3 px-5 py-3 text-[13.5px]">{children}</li>;
const When = ({ at, by }: { at: string; by?: string }) => (
  <span className="ml-auto text-right text-[12.5px] text-text-3">
    {formatDateTime(at)}
    {by && <span className="block">{by}</span>}
  </span>
);

async function VehicleFile({ params }: Pick<PageProps<"/police/traffic/signalement/[plate]">, "params">) {
  const plate = normPlate(decodeURIComponent((await params).plate));
  const [reports, seizures, boots, tickets, incidents, groups, vehicles, dir, me] = await Promise.all([
    listTdReports(), listSeizures(), listBoots(), listSimple("ticket"), listIncidents(), listGroups(), listVehicles(), directory(), requireMe(),
  ]);
  const same = (p?: string) => !!p && normPlate(p) === plate;
  const mine = reports.filter((r) => r.plate === plate);
  const seized = seizures.filter((z) => z.plate === plate);
  const booted = boots.filter((b) => b.plate === plate);
  const fined = tickets.filter((t) => same(t.plate));
  const involved = incidents.filter((i) => i.vehicles?.some((v) => same(v.plate)) || i.infos?.some((n) => same(n.plate)));
  const known = vehicles.find((v) => same(v.plate));
  if (!mine.length && !seized.length && !booted.length && !fined.length && !involved.length && !known) notFound();
  const canDelete = commands(me, "Traffic Division");
  const model = [known?.model ?? mine.find((r) => r.model)?.model, known?.color ?? mine.find((r) => r.color)?.color].filter((x) => x && x !== "—").join(" · ");
  const total = mine.length + involved.length + seized.length + booted.length + fined.length;

  return (
    <>
      <PageHeader
        back={{ href: "/police/traffic/signalement", label: "Véhicules signalés" }}
        title={<span className="flex flex-wrap items-center gap-3"><Plate>{plate}</Plate> Dossier du véhicule</span>}
        description={`${model || "Modèle inconnu"} · ${total} fait${total > 1 ? "s" : ""} enregistré${total > 1 ? "s" : ""}`}
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid gap-5">
          <Panel title={`Signalements (${mine.length})`}>
            {mine.length ? (
              <ul className="divide-y divide-line">
                {mine.map((r) => (
                  <Line key={r.id}>
                    <Badge tone={r.reason === "Volé" || r.reason === "Recherché" ? "danger" : "warn"}>{r.reason}</Badge>
                    <span className="min-w-0 flex-1">
                      {r.place ?? "Lieu non précisé"}
                      {r.details && <span className="block whitespace-pre-line text-[12.5px] text-text-2">{r.details}</span>}
                    </span>
                    <When at={r.createdAt} by={r.by} />
                    <form action={setReportStatus}>
                      <input type="hidden" name="id" value={r.id} />
                      <AutoSubmitSelect label={`Statut du signalement`} name="status" value={r.status} options={REPORT_STATUS} placeholder="Statut" />
                    </form>
                    {canDelete && <RowDelete action={deleteTdReport.bind(null, r.id)} label={`ce signalement de ${plate}`} />}
                  </Line>
                ))}
              </ul>
            ) : (
              <Empty>Aucun signalement.</Empty>
            )}
          </Panel>
          <Panel title={`Incidents (${involved.length})`}>
            {involved.length ? (
              <ul className="divide-y divide-line">
                {involved.map((i) => (
                  <Line key={i.id}>
                    <Link href={`/police/incidents/${i.id}`} className="min-w-0 flex-1 font-medium text-accent-ink underline-offset-4 hover:underline">
                      {incidentTitle(i, groups)}
                      <span className="block text-[12.5px] font-normal text-text-2">{i.location}</span>
                    </Link>
                    <Badge tone={i.closedAt ? "neutral" : "danger"}>{i.closedAt ? "Clos" : "En cours"}</Badge>
                    <When at={i.openedAt} />
                  </Line>
                ))}
              </ul>
            ) : (
              <Empty>Aucun incident avec ce véhicule.</Empty>
            )}
          </Panel>
          <Panel title={`Saisies et sabots (${seized.length + booted.length})`} action={<Link href="/police/traffic/saisies" className="text-[13px] text-accent hover:underline">Saisies</Link>}>
            {seized.length || booted.length ? (
              <ul className="divide-y divide-line">
                {seized.map((z) => (
                  <Line key={z.id}>
                    <Badge tone={z.ended ? "neutral" : "danger"}>{z.ended ? `Saisie · ${z.ended.outcome.toLowerCase()}` : "En fourrière"}</Badge>
                    <span className="min-w-0 flex-1">{z.reason} · {z.place}</span>
                    <When at={z.createdAt} by={z.by} />
                  </Line>
                ))}
                {booted.map((b) => (
                  <Line key={b.id}>
                    <Badge tone={b.removed ? "neutral" : "danger"}>{b.removed ? "Sabot retiré" : "Sabot posé"}</Badge>
                    <span className="min-w-0 flex-1">{b.reason} · {b.place}</span>
                    <When at={b.createdAt} by={b.by} />
                  </Line>
                ))}
              </ul>
            ) : (
              <Empty>Aucune saisie ni sabot.</Empty>
            )}
          </Panel>
          <Panel title={`Tickets routiers (${fined.length})`}>
            {fined.length ? (
              <ul className="divide-y divide-line">
                {fined.map((t) => (
                  <Line key={t.id}>
                    <span className="min-w-0 flex-1">
                      {getCharge(t.charge ?? "")?.label ?? "Contravention"}
                      <span className="block text-[12.5px] text-text-2">{t.place}</span>
                    </span>
                    <Badge tone={t.status === "Payé" ? "ok" : "warn"}>{t.status}</Badge>
                    <When at={t.createdAt} by={t.createdBy} />
                  </Line>
                ))}
              </ul>
            ) : (
              <Empty>Aucun ticket.</Empty>
            )}
          </Panel>
        </div>
        <Panel title="Registre des véhicules">
          {known ? (
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 p-5 text-[13px]">
              <dt className="text-text-3">Modèle</dt><dd>{known.model}</dd>
              <dt className="text-text-3">Couleur</dt><dd>{known.color || "—"}</dd>
              <dt className="text-text-3">Propriétaire</dt><dd><CitizenLink id={known.ownerId} name={known.ownerId ? dir.citizenName(known.ownerId) : undefined} /></dd>
              <dt className="text-text-3">Statut</dt><dd><Badge tone={known.status === "En règle" ? "ok" : known.status === "Fourrière" ? "neutral" : "danger"}>{known.status}</Badge></dd>
            </dl>
          ) : (
            <Empty>Plaque absente du registre.</Empty>
          )}
        </Panel>
      </div>
    </>
  );
}
