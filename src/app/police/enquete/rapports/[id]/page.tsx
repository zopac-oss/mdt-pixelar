import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Car, Crosshair, FolderSearch, Pencil, Printer, RotateCcw, Siren, Trash2, Users, UsersRound } from "lucide-react";
import { directory, formatDateTime, fullName, getFile, getIncident, listGroups, listVehicles, listWeapons } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { requireMe } from "@/lib/me";
import { logView } from "../../journal";
import { Badge, BackLink, Panel } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { ConfirmAction } from "@/components/ConfirmAction";
import { Textarea } from "@/components/form";
import { Modal } from "@/components/Modal";
import { ImageZoom, ZoomArea } from "@/components/ImageZoom";
import { canOpenFile } from "../../dossiers/model";
import { inPoleC, metroAccess } from "../../access";
import { platoon } from "../../poles/platoons";
import { PoleIcon } from "../../PoleIcon";
import { canReadReport, getMetroReport, reportRights } from "../data";
import { deleteReport, reviewReport } from "../actions";
import { STATUS_TONE, reportType, shownDate } from "../types";

export const metadata: Metadata = { title: "Rapport Metro" };

const row = "flex items-center gap-3 px-5 py-2.5 text-[13.5px]";
const open = "grid size-8 shrink-0 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text";

export default async function MetroReportPage({ params }: PageProps<"/police/enquete/rapports/[id]">) {
  const { id } = await params;
  const me = await requireMe();
  const [r, a] = await Promise.all([getMetroReport(id), metroAccess(me)]);
  if (!r || !canReadReport(me, a, r)) notFound();
  await logView(me, "Rapport", `${r.number} · ${r.title}`, `/police/enquete/rapports/${r.id}`);
  const [dir, vehicles, weapons, groups, incident, file, rights] = await Promise.all([
    directory(),
    listVehicles(),
    listWeapons(),
    listGroups(),
    r.incidentId ? getIncident(r.incidentId) : null,
    r.fileId ? getFile(r.fileId) : null,
    reportRights(me, a, r),
  ]);
  const t = reportType(r.type);
  const p = platoon(r.pole)!;
  const group = groups.find((g) => g.id === r.groupId);
  const fileOpen = !!file && inPoleC(a) && canOpenFile(me, file);
  const vs = r.vehicleIds.map((v) => vehicles.find((x) => x.id === v)).filter((x) => !!x);
  const ws = r.weaponIds.map((w) => weapons.find((x) => x.id === w)).filter((x) => !!x);
  const hasLinks = r.citizens.length + vs.length + ws.length > 0 || incident || file || group;

  return (
    <>
      <BackLink href="/police/enquete/rapports">Rapports Metro</BackLink>
      <header className="mb-5 flex flex-wrap items-start gap-4">
        <PoleIcon slug={p.slug} size={44} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-semibold tracking-tight">{r.title}</h1>
            <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
          </div>
          <p className="mt-1 text-[13px] text-text-3">
            <span className="tabular font-medium text-text-2">{r.number}</span> · {t?.label} ({t?.pole === "all" ? "commun à tous les Platoons" : `propre au ${p.name}`}) · {p.name} · rédigé par {dir.agentName(r.createdBy)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {rights.edit && <Link href={`/police/enquete/rapports/${r.id}/modifier`} className="btn btn-ghost"><Pencil aria-hidden className="size-4" /> Modifier</Link>}
          {rights.reopen && (
            <Modal title="Rouvrir le rapport" subtitle={`${r.number} repasse « À corriger » : son auteur pourra le modifier.`} triggerClass="btn btn-ghost" trigger={<><RotateCcw aria-hidden className="size-4" /> Rouvrir</>}>
              <ActionForm action={reviewReport} submit="Rouvrir pour correction">
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="decision" value="reopen" />
                <Textarea label="Motif" name="note" />
              </ActionForm>
            </Modal>
          )}
          <Link href={`/police/enquete/rapports/${r.id}/imprimer`} className="btn btn-ghost"><Printer aria-hidden className="size-4" /> Imprimer</Link>
          {rights.remove && (
            <ConfirmAction danger action={deleteReport.bind(null, r.id)} ask={`Supprimer ${r.number} ? Une copie reste dans le journal.`}>
              <Trash2 aria-hidden className="size-4" /> Supprimer
            </ConfirmAction>
          )}
        </div>
      </header>

      {r.review && r.status !== "Soumis" && (
        <div className={`mb-4 rounded-[var(--radius)] border px-4 py-3 text-[13.5px] ${r.status === "Validé" ? "border-ok/30 bg-ok-soft" : "border-warn/30 bg-warn-soft"}`}>
          <p className="font-medium">{r.status === "Validé" ? "Validé" : "À corriger"} par {dir.agentName(r.review.by)} le {formatDateTime(r.review.at)}</p>
          {r.review.note && <p className="mt-1 whitespace-pre-line text-text-2">{r.review.note}</p>}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="card p-5">
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-[12px] font-medium tracking-wide text-text-3 uppercase">Date des faits</dt>
              <dd className="tabular mt-0.5 text-[14px]">{shownDate(r.date)}</dd>
            </div>
            <div>
              <dt className="text-[12px] font-medium tracking-wide text-text-3 uppercase">Lieu</dt>
              <dd className="mt-0.5 text-[14px]">{r.place || "—"}</dd>
            </div>
            {(t?.fields ?? []).map((f) => {
              const v = r.fields[f.id];
              if (!v) return null;
              return (
                <div key={f.id} className={f.kind === "textarea" ? "sm:col-span-2" : ""}>
                  <dt className="text-[12px] font-medium tracking-wide text-text-3 uppercase">{f.label}</dt>
                  <dd className="mt-0.5 text-[14px] whitespace-pre-line">{f.kind === "datetime" ? shownDate(v) : v}</dd>
                </div>
              );
            })}
          </dl>
          {!!r.photos?.length && (
            <div className="mt-5 border-t border-line pt-4">
              <p className="mb-2 text-[12px] font-medium tracking-wide text-text-3 uppercase">Photos ({r.photos.length})</p>
              <ZoomArea>
                <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                  {r.photos.map((ph, i) => <li key={ph.id}><ImageZoom src={ph.data} alt={`Photo ${i + 1} du rapport`} className="aspect-square w-full rounded-md border border-line object-cover" /></li>)}
                </ul>
              </ZoomArea>
            </div>
          )}
        </section>

        <div className="grid content-start gap-4">
          {rights.review && (
            <Panel title="Validation">
              <ActionForm
                action={reviewReport}
                className="px-5 pb-5"
                footer={
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" name="decision" value="ok" className="btn btn-primary h-10">Valider</button>
                    <button type="submit" name="decision" value="fix" className="btn btn-ghost h-10">Renvoyer en correction</button>
                  </div>
                }
              >
                <input type="hidden" name="id" value={r.id} />
                <Textarea label="Remarque" name="note" placeholder="Obligatoire pour un renvoi : ce qu'il faut corriger." className="min-h-20" />
              </ActionForm>
            </Panel>
          )}
          {r.agentIds.length > 0 && (
            <Panel title={`Agents présents (${r.agentIds.length})`} icon={Users}>
              <ul className="divide-y divide-line border-t border-line">
                {r.agentIds.map((x) => <li key={x} className={row}>{dir.agentName(x)}</li>)}
              </ul>
            </Panel>
          )}
          {hasLinks && (
            <Panel title="Fiches liées">
              <ul className="divide-y divide-line border-t border-line">
                {r.citizens.map((c) => {
                  const cit = dir.citizen(c.id);
                  return (
                    <li key={c.id} className={row}>
                      <Users aria-hidden className="size-4 shrink-0 text-accent-ink" />
                      <span className="min-w-0 flex-1 truncate">{cit ? fullName(cit) : "Citoyen supprimé"}</span>
                      {c.role && <Badge>{c.role}</Badge>}
                      {cit && <Link href={`/police/citizens/${cit.id}`} aria-label="Ouvrir la fiche citoyen" className={open}><ArrowUpRight aria-hidden className="size-4" /></Link>}
                    </li>
                  );
                })}
                {vs.map((v) => (
                  <li key={v.id} className={row}>
                    <Car aria-hidden className="size-4 shrink-0 text-accent-ink" />
                    <span className="min-w-0 flex-1 truncate"><span className="tabular font-medium">{v.plate}</span> · {v.model}</span>
                    {v.status !== "En règle" && <Badge tone="danger">{v.status}</Badge>}
                    <Link href={v.ownerId ? `/police/citizens/${v.ownerId}?tab=biens` : "/police/registry/vehicles"} aria-label="Ouvrir" className={open}><ArrowUpRight aria-hidden className="size-4" /></Link>
                  </li>
                ))}
                {ws.map((w) => (
                  <li key={w.id} className={row}>
                    <Crosshair aria-hidden className="size-4 shrink-0 text-accent-ink" />
                    <span className="min-w-0 flex-1 truncate"><span className="tabular font-medium">{w.serial}</span> · {w.model}</span>
                    <Link href={w.ownerId ? `/police/citizens/${w.ownerId}?tab=biens` : "/police/registry/weapons"} aria-label="Ouvrir" className={open}><ArrowUpRight aria-hidden className="size-4" /></Link>
                  </li>
                ))}
                {incident && (
                  <li className={row}>
                    <Siren aria-hidden className="size-4 shrink-0 text-accent-ink" />
                    <span className="min-w-0 flex-1 truncate">{incidentTitle(incident, groups)}</span>
                    <Link href={`/police/incidents/${incident.id}`} aria-label="Ouvrir l'incident" className={open}><ArrowUpRight aria-hidden className="size-4" /></Link>
                  </li>
                )}
                {file && (
                  <li className={row}>
                    <FolderSearch aria-hidden className="size-4 shrink-0 text-accent-ink" />
                    <span className="min-w-0 flex-1 truncate">Dossier : {fileOpen ? file.name : "confidentiel"}</span>
                    {fileOpen && <Link href={`/police/enquete/dossiers/${file.id}?tab=rapports`} aria-label="Ouvrir le dossier" className={open}><ArrowUpRight aria-hidden className="size-4" /></Link>}
                  </li>
                )}
                {group && (
                  <li className={row}>
                    <UsersRound aria-hidden className="size-4 shrink-0 text-accent-ink" />
                    <span className="min-w-0 flex-1 truncate">{group.name}</span>
                    {inPoleC(a) && <Link href={`/police/enquete/groupuscules/${group.id}`} aria-label="Ouvrir le groupuscule" className={open}><ArrowUpRight aria-hidden className="size-4" /></Link>}
                  </li>
                )}
              </ul>
            </Panel>
          )}
          <Panel title="Historique">
            <ol className="space-y-2 border-t border-line px-5 py-3 text-[12.5px]">
              {r.history.map((h, i) => (
                <li key={i}><span className="text-text">{h.text}</span> <span className="text-text-3">· {dir.agentName(h.by)} · {formatDateTime(h.at)}</span></li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}
