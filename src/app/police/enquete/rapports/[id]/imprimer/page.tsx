import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { directory, fullName, getIncident, listGroups, listVehicles, listWeapons } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { requireMe } from "@/lib/me";
import { get } from "@/lib/store";
import type { AgentProfile } from "@/lib/unit";
import { BackLink } from "@/components/ui";
import { PrintViewer } from "@/components/print/PrintViewer";
import { Block, DocBody, DocFooter, DocHeader, Item, Sheet, Signature } from "@/components/print/Sheet";
import { metroAccess } from "../../../access";
import { platoon, poleSeal } from "../../../poles/platoons";
import { canReadReport, getMetroReport } from "../../data";
import { reportType, shownDate } from "../../types";

export const metadata: Metadata = { title: "Imprimer le rapport Metro" };

/** Impression (ou PDF) d'un rapport de pôle, au format des documents LSPD. */
export default async function PrintMetroReportPage({ params }: PageProps<"/police/enquete/rapports/[id]/imprimer">) {
  const { id } = await params;
  const me = await requireMe();
  const [r, a] = await Promise.all([getMetroReport(id), metroAccess(me)]);
  if (!r || !canReadReport(me, a, r)) notFound();
  const [dir, vehicles, weapons, groups, incident] = await Promise.all([directory(), listVehicles(), listWeapons(), listGroups(), r.incidentId ? getIncident(r.incidentId) : null]);
  const t = reportType(r.type);
  const p = platoon(r.pole)!;
  const seal = poleSeal(r.pole);
  const author = dir.agent(r.createdBy);
  const profile = author ? await get<AgentProfile>("agent", r.createdBy) : null;
  const service = author?.service ?? "LSPD";
  const reviewer = r.status === "Validé" && r.review ? dir.agent(r.review.by) : undefined;
  const long = (t?.fields ?? []).filter((f) => f.kind === "textarea" && r.fields[f.id]);
  const short = (t?.fields ?? []).filter((f) => f.kind !== "textarea" && r.fields[f.id]);
  const label = t?.label ?? "Rapport";
  return (
    <>
      <BackLink href={`/police/enquete/rapports/${r.id}`} className="no-print">Retour au rapport</BackLink>
      <PrintViewer fileName={`${label} - ${r.number}`} title={`Imprimer : ${label.toLowerCase()}`} pages={["le rapport"]} description={`${p.name} · ${p.unit}. Statut : ${r.status}.`}>
        <Sheet label="le rapport" watermark={seal.watermark}>
          <DocHeader service={service} title={label} note={`Metropolitan Division · ${p.name} (${p.unit})`} reference={r.number} date={shownDate(r.date)} />
          <DocBody>
            <Block title="Informations">
              <div className="grid grid-cols-3 gap-x-4 gap-y-2.5">
                <Item label="Titre" wide>{r.title}</Item>
                <Item label="Date des faits">{shownDate(r.date)}</Item>
                <Item label="Lieu">{r.place}</Item>
                <Item label="Rédacteur">{dir.agentName(r.createdBy)}</Item>
                <Item label="Statut">{r.status}</Item>
                {short.map((f) => <Item key={f.id} label={f.label}>{f.kind === "datetime" ? shownDate(r.fields[f.id]) : r.fields[f.id]}</Item>)}
              </div>
            </Block>
            {r.agentIds.length > 0 && (
              <Block title="Agents présents">
                <p className="text-[11px]">{r.agentIds.map((x) => dir.agentName(x)).join(" · ")}</p>
              </Block>
            )}
            {(r.citizens.length > 0 || r.vehicleIds.length > 0 || r.weaponIds.length > 0 || incident || r.groupId) && (
              <Block title="Fiches liées">
                <ul className="space-y-1 text-[11px]">
                  {r.citizens.map((c) => {
                    const cit = dir.citizen(c.id);
                    return <li key={c.id}>Citoyen : {cit ? fullName(cit) : "supprimé"}{c.role ? ` (${c.role})` : ""}</li>;
                  })}
                  {r.vehicleIds.map((v) => {
                    const x = vehicles.find((y) => y.id === v);
                    return x && <li key={v}>Véhicule : {x.plate} · {x.model}{x.ownerId ? ` · ${dir.citizenName(x.ownerId)}` : ""}</li>;
                  })}
                  {r.weaponIds.map((w) => {
                    const x = weapons.find((y) => y.id === w);
                    return x && <li key={w}>Arme : {x.serial} · {x.model}{x.ownerId ? ` · ${dir.citizenName(x.ownerId)}` : ""}</li>;
                  })}
                  {incident && <li>Incident : {incidentTitle(incident, groups)}</li>}
                  {r.groupId && <li>Groupuscule : {groups.find((g) => g.id === r.groupId)?.name}</li>}
                </ul>
              </Block>
            )}
            {long.map((f) => (
              <Block key={f.id} title={f.label} long>
                <p className="text-[11px] leading-relaxed whitespace-pre-line">{r.fields[f.id]}</p>
              </Block>
            ))}
            {!!r.photos?.length && (
              <Block title="Photos jointes">
                <div className="grid grid-cols-2 gap-3">
                  {r.photos.map((ph, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={ph.id} src={ph.data} alt={`Photo ${i + 1}`} className="max-h-[300px] w-full rounded border border-[#e3e5ea] object-contain" />
                  ))}
                </div>
              </Block>
            )}
            <div className="flex gap-4 py-6">
              <Signature label="Signature du rédacteur" name={author ? fullName(author) : undefined} date={shownDate(r.date).split(" ")[0]} font={profile?.signatureFont} stamp={seal.stamp} />
              <Signature label="Validation de l'encadrement" name={reviewer ? fullName(reviewer) : undefined} stamp={reviewer ? seal.stamp : ""} />
            </div>
          </DocBody>
          <DocFooter service={service} reference={r.number} />
        </Sheet>
      </PrintViewer>
    </>
  );
}
