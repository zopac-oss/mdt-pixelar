import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Car, Crosshair, FilePlus2, FlaskConical, FileText, FileSignature, Folder, Lock, MessageSquare, Settings2, Trash2, TriangleAlert, UserMinus, X } from "lucide-react";
import { activeWarrants, directory, formatDateTime, fullName, getFile, listBracelets, listGroups, listIncidents, listReports, listSimple, listStatements, listVehicles, listWeapons } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { commands, getMe, isHighRank } from "@/lib/me";
import { listTdReports } from "@/app/police/traffic/data";
import { normPlate } from "@/app/police/traffic/model";
import { listMetroReports } from "../../rapports/data";
import { STATUS_TONE, reportType, shownDate } from "../../rapports/types";
import { platoon } from "../../poles/platoons";
import { ConfirmAction } from "@/components/ConfirmAction";
import { ImageZoom, ZoomArea } from "@/components/ImageZoom";
import { Reveal } from "@/components/Reveal";
import { deleteDivisionItem } from "@/lib/division-actions";
import { Avatar, Badge, BackLink } from "@/components/ui";
import { Modal } from "@/components/Modal";
import { cn } from "@/lib/cn";
import { AccessForm, CopyButton, DocumentForm, LinkPicker, MemberSearch, PublicLinkButton } from "../FileForms";
import { MemberPhoto } from "../MemberPhoto";
import { unlinkFileItem } from "../actions";
import { canOpenFile, fileGroup, filePhotos } from "../model";
import { logView } from "../../journal";
import { fileLabel } from "@/lib/discord-log";
import { sanitizeHtml } from "@/lib/html";

export const metadata: Metadata = { title: "Dossier d'enquête" };

const TABS = [
  { key: "synthese", label: "Synthèse" },
  { key: "membres", label: "Membres" },
  { key: "vehicules", label: "Véhicules" },
  { key: "armes", label: "Armes" },
  { key: "rapports", label: "Rapports" },
  { key: "documents", label: "Documents" },
  { key: "photos", label: "Photos" },
  { key: "incidents", label: "Incidents" },
  { key: "interrogatoires", label: "Interrogatoires" },
] as const;

const iconBtn = "grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text";

function Remove({ file, item, label, icon = "x" }: { file: string; item: string; label: string; icon?: "x" | "user" }) {
  return (
    <form action={unlinkFileItem}>
      <input type="hidden" name="file" value={file} />
      <input type="hidden" name="item" value={item} />
      <button type="submit" aria-label={label} title={label} className={iconBtn + " hover:text-danger"}>
        {icon === "user" ? <UserMinus aria-hidden className="size-4" /> : <X aria-hidden className="size-4" />}
      </button>
    </form>
  );
}

const Empty = ({ icon: Icon, children }: { icon: typeof Folder; children: React.ReactNode }) => (
  <div className="flex flex-col items-center gap-2 rounded-[var(--radius)] border border-dashed border-line px-6 py-10 text-center">
    <Icon aria-hidden className="size-7 text-text-3" />
    <p className="text-[13.5px] text-text-2">{children}</p>
  </div>
);

const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;

export default async function FilePage({ params, searchParams }: PageProps<"/police/enquete/dossiers/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "synthese";
  const [file, me, dir, groups, incidents, statements, evidence, vehicles, weapons, warrants, arrests, bracelets, metroReports, tdReports] = await Promise.all([
    getFile(id), getMe(), directory(), listGroups(), listIncidents(), listStatements(), listSimple("evidence"),
    listVehicles(), listWeapons(), activeWarrants(), listReports(), listBracelets(), listMetroReports(), listTdReports(),
  ]);
  if (!file || !canOpenFile(me, file)) notFound();
  await logView(me, "Dossier d'enquête", file.name, `/police/enquete/dossiers/${file.id}`, fileLabel(file));
  const group = fileGroup(file, groups);
  const photos = filePhotos(file, group, evidence);
  const owner = !!me && (file.createdBy === me.username || isHighRank(me));
  const interrogations = statements.filter((s) => s.kind === "Interrogatoire");
  const weaponIds = file.weaponIds ?? [];
  const fileReports = metroReports.filter((r) => r.fileId === file.id);
  const memberIds = new Set(file.members.map((m) => m.citizenId));
  const owned = (ownerId?: string) => !!ownerId && memberIds.has(ownerId);
  const ownerLabel = (ownerId?: string) => `${ownerId ? dir.citizenName(ownerId) : "Sans propriétaire"}${owned(ownerId) ? " · membre du dossier" : ""}`;

  // Véhicules : le registre, et les plaques signalées par la Traffic Division (« Signaler un véhicule »), même hors registre
  const signalsOf = (plate: string) => tdReports.filter((r) => r.plate === normPlate(plate));
  const vehicleHref = (plate: string) => `/police/enquete/dossiers/${file.id}/vehicule/${encodeURIComponent(normPlate(plate))}`;
  type LinkedVehicle = { id: string; plate: string; model: string; ownerId?: string; status?: string };
  const unregistered = (plate: string): LinkedVehicle => ({ id: plate, plate, model: signalsOf(plate).find((r) => r.model)?.model ?? "Modèle inconnu" });
  const linkedVehicles: LinkedVehicle[] = [
    ...(file.vehicleIds ?? []).map((vid) => vehicles.find((v) => v.id === vid)).filter((v) => !!v),
    // Plaque entrée au registre depuis : sa fiche complète l'affichage, le lien garde la plaque
    ...(file.plates ?? []).map((plate) => {
      const v = vehicles.find((x) => normPlate(x.plate) === plate);
      return v ? { ...v, id: plate } : unregistered(plate);
    }),
  ];
  const linkedPlates = new Set(linkedVehicles.map((v) => normPlate(v.plate)));
  const registered = new Set(vehicles.map((v) => normPlate(v.plate)));
  const reportedOnly = [...new Set(tdReports.map((r) => r.plate))].filter((p) => !registered.has(p)).map(unregistered);
  const vehicleChoices = [...vehicles, ...reportedOnly]
    .filter((v: LinkedVehicle) => !linkedPlates.has(normPlate(v.plate)))
    .map((v: LinkedVehicle) => ({ v, signals: signalsOf(v.plate) }))
    .sort((x, y) => Number(owned(y.v.ownerId)) - Number(owned(x.v.ownerId)) || Number(y.signals.length > 0) - Number(x.signals.length > 0))
    .map(({ v, signals }) => ({
      id: v.id,
      what: v.status ? ("vehicle" as const) : ("plate" as const),
      title: `${v.plate} · ${v.model}`,
      sub: [v.status ? `${ownerLabel(v.ownerId)} · ${v.status}` : "Hors registre", signals[0] && `Signalé : ${signals[0].reason}${signals[0].place ? `, ${signals[0].place}` : ""}`].filter(Boolean).join(" · "),
      badge: signals.length ? `Dossier Traffic · ${signals.length}` : undefined,
      href: signals.length ? vehicleHref(v.plate) : undefined,
    }));
  const count = { synthese: file.members.length, vehicules: linkedVehicles.length, armes: weaponIds.length, rapports: fileReports.length, membres: file.members.length, documents: file.documents.length, photos: photos.length, incidents: file.incidentIds.length, interrogatoires: file.statementIds.length };
  const inFile = new Set(file.members.map((m) => m.citizenId));
  const added = (itemId: string) => file.links?.[itemId];
  const type = group?.type ?? (file.type !== "Autre" ? file.type : undefined);

  return (
    <>
      <BackLink href="/police/enquete/dossiers">Retour aux dossiers</BackLink>
      <header className="mb-5 flex flex-wrap items-start gap-4">
        <div className="min-w-[min(100%,24rem)] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="flex items-center gap-2 text-[22px] font-semibold tracking-tight">
              <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: file.color ?? "#f59e0b" }} />
              {file.name}
            </h1>
            {type && <Badge>{type}</Badge>}
            {file.confidential && <Badge tone="warn">Confidentiel</Badge>}
            {file.status === "Clos" && <Badge>Clos</Badge>}
            {file.priority && file.priority !== "Normale" && <Badge tone={file.priority === "Urgente" ? "danger" : file.priority === "Haute" ? "warn" : "neutral"}>Priorité {file.priority.toLowerCase()}</Badge>}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[13px] text-text-3">
            {file.confidential && (
              <span className="inline-flex items-center gap-1">
                <Lock aria-hidden className="size-3.5" /> {plural(file.allowed.length, "agent")} autorisé{file.allowed.length > 1 ? "s" : ""}
              </span>
            )}
            <span>Créé par {dir.agentName(file.createdBy)} le {formatDateTime(file.createdAt)}</span>
            <Link href="/police/enquete/dispatch" className="hover:text-text">
              {file.leadId ? <>Enquêteur principal : <span className="text-text-2">{dir.agentName(file.leadId)}</span></> : "Pas encore attribué"}
              {file.team?.length ? ` · Équipe : ${file.team.length}` : ""}
            </Link>
          </p>
          {file.summary && <p className="mt-2 max-w-3xl text-[13.5px] whitespace-pre-line text-text-2">{file.summary}</p>}
        </div>
        <div className="flex flex-wrap items-start gap-2">
          {commands(me, "Metropolitan Division") && (
            <ConfirmAction danger action={deleteDivisionItem.bind(null, "metro-file", file.id, false)} ask={`Supprimer le dossier « ${file.name} » ? Une copie reste dans le journal.`}>
              <Trash2 aria-hidden className="size-4" /> Supprimer
            </ConfirmAction>
          )}
          <Link href={`/police/enquete/dossiers/${file.id}/descente`} className="btn btn-primary">
            <FileSignature aria-hidden className="size-4" /> Dossier de descente
          </Link>
          {owner && (
            <Modal title="Accès au dossier" subtitle={file.name} triggerClass="btn btn-ghost" trigger={<><Settings2 aria-hidden className="size-4" /> Accès</>}>
              <AccessForm file={file.id} status={file.status} confidential={file.confidential} agents={dir.agents.filter((a) => !file.allowed.includes(a.id) && a.id !== file.createdBy).map((a) => ({ id: a.id, name: `${a.matricule} | ${fullName(a)}` }))} />
              <p className="mt-5 mb-2 text-[13px] font-medium text-text-2">Agents autorisés</p>
              {file.allowed.length ? (
                <ul className="divide-y divide-line rounded-[var(--radius)] border border-line">
                  {file.allowed.map((aid) => (
                    <li key={aid} className="flex items-center gap-2 px-3 py-1.5 text-[13.5px]">
                      <span className="flex-1">{dir.agentName(aid)}</span>
                      <Remove file={file.id} item={aid} label={`Retirer ${dir.agentName(aid)}`} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] text-text-3">{file.confidential ? "Seul l'auteur et le Command Staff y ont accès." : "Dossier visible par toute la Metropolitan Division."}</p>
              )}
            </Modal>
          )}
          <PublicLinkButton file={file.id} token={file.publicToken} />
        </div>
      </header>

      <nav aria-label="Parties du dossier" className="mb-4 flex flex-wrap gap-x-1 border-b border-line">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn("-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2.5 text-[13.5px] text-text-2 hover:text-text", tab === t.key ? "border-accent font-medium text-text" : "border-transparent")}
          >
            {t.label}
            {t.key !== "synthese" && <span className="tabular rounded bg-raised px-1.5 text-[11.5px] text-text-3">{count[t.key]}</span>}
          </Link>
        ))}
      </nav>

      {tab === "synthese" && (
        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {[
              { label: "Membres", n: file.members.length, href: "?tab=membres" },
              { label: "Véhicules liés", n: linkedVehicles.length, href: "?tab=vehicules" },
              { label: "Armes liées", n: weaponIds.length, href: "?tab=armes" },
              { label: "Rapports Metro", n: fileReports.length, href: "?tab=rapports" },
              { label: "Mandats actifs", n: warrants.filter((w) => memberIds.has(w.citizenId)).length, warn: true },
              { label: "Incidents", n: file.incidentIds.length, href: "?tab=incidents" },
            ].map((x) => {
              const inner = (
                <>
                  <span className={cn("tabular block text-[20px] font-semibold leading-tight", x.warn && x.n > 0 && "text-danger")}>{x.n}</span>
                  <span className="block text-[12.5px] text-text-2">{x.label}</span>
                </>
              );
              return x.href ? <Link key={x.label} href={x.href} className="card px-4 py-3 hover:bg-hover">{inner}</Link> : <div key={x.label} className="card px-4 py-3">{inner}</div>;
            })}
          </div>
          {file.members.length ? (
            <div className="card @container/stack">
              <table className="@max-[900px]/stack:stacked w-full text-[13px]">
                <thead>
                  <tr className="border-b border-line text-left text-[12px] text-text-3">
                    <th className="px-4 py-2.5 font-medium">Individu</th>
                    <th className="px-3 py-2.5 font-medium">Alertes</th>
                    <th className="px-3 py-2.5 font-medium">Véhicules</th>
                    <th className="px-3 py-2.5 font-medium">Armes</th>
                    <th className="px-3 py-2.5 font-medium">Casier</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {file.members.map((m) => {
                    const c = dir.citizen(m.citizenId);
                    if (!c) return null;
                    const g = groups.find((x) => x.members.some((y) => y.citizenId === c.id));
                    const cv = vehicles.filter((v) => v.ownerId === c.id);
                    const cw = weapons.filter((w) => w.ownerId === c.id);
                    const ras = arrests.filter((r) => r.citizenIds.includes(c.id));
                    const flags = [
                      c.mostWanted && { t: "Most wanted", tone: "danger" as const },
                      warrants.some((w) => w.citizenId === c.id) && { t: "Mandat actif", tone: "danger" as const },
                      c.dangerous && { t: "Dangereux", tone: "warn" as const },
                      bracelets.some((b) => b.citizenId === c.id && b.status === "Actif") && { t: "Bracelet", tone: "warn" as const },
                      c.deceased && { t: "Décédé", tone: "neutral" as const },
                    ].filter((x) => !!x);
                    return (
                      <tr key={c.id} className="align-top">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={fullName(c)} photo={m.photo ?? c.photo} size={32} />
                            <div className="min-w-0">
                              <p className="truncate font-medium">{fullName(c)}</p>
                              <p className="truncate text-[12px] text-text-3">{g ? g.name : c.affiliation || "Sans appartenance"}</p>
                            </div>
                          </div>
                        </td>
                        <td data-label="Alertes" className="px-3 py-2.5"><div className="flex flex-wrap gap-1">{flags.length ? flags.map((f) => <Badge key={f.t} tone={f.tone}>{f.t}</Badge>) : <span className="text-text-3">Aucune</span>}</div></td>
                        <td data-label="Véhicules" className="px-3 py-2.5">{cv.length ? cv.map((v) => <p key={v.id} className="tabular">{v.plate} <span className="text-text-3">{v.model}</span>{v.status !== "En règle" && <span className="text-danger"> · {v.status}</span>}</p>) : <span className="text-text-3">—</span>}</td>
                        <td data-label="Armes" className="px-3 py-2.5">{cw.length ? cw.map((w) => <p key={w.id} className="tabular">{w.serial} <span className="text-text-3">{w.model}</span></p>) : <span className="text-text-3">—</span>}</td>
                        <td data-label="Casier" className="px-3 py-2.5">{ras.length ? <span>{ras.length} rapport{ras.length > 1 ? "s" : ""} <span className="text-text-3">· dernier {ras[0].number}</span></span> : <span className="text-text-3">Vierge</span>}</td>
                        <td className="px-2 py-2"><Link href={`/police/citizens/${c.id}`} aria-label="Ouvrir la fiche citoyen" title="Ouvrir la fiche citoyen" className={iconBtn}><ArrowUpRight aria-hidden className="size-4" /></Link></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty icon={Folder}>Ajoutez des membres au dossier : leurs véhicules, armes, mandats et casiers s&apos;afficheront ici.</Empty>
          )}
        </section>
      )}

      {tab === "vehicules" && (
        <section className="space-y-4">
          <LinkPicker
            file={file.id}
            what="vehicle"
            placeholder="Commencez à taper une plaque (ou un modèle, un propriétaire)..."
            empty="Aucun véhicule trouvé, ni au registre ni dans les signalements de la Traffic Division."
            items={vehicleChoices}
          />
          {linkedVehicles.length ? (
            <ul className="divide-y divide-line card">
              {linkedVehicles.map((v) => {
                const by = added(v.id);
                const signals = signalsOf(v.plate);
                return (
                  <li key={v.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <Car aria-hidden className="size-4 shrink-0 text-accent-ink" />
                    <div className="min-w-0 flex-1 basis-[200px]">
                      <p className="truncate text-[13.5px] font-medium"><span className="tabular">{v.plate}</span> · {v.model}</p>
                      <p className="text-[12px] text-text-3">
                        {v.status ? (v.ownerId ? `Propriétaire : ${dir.citizenName(v.ownerId)}` : "Sans propriétaire") : "Hors registre des véhicules"}
                        {by && ` · Ajouté par ${dir.agentName(by.by)}`}
                      </p>
                      {signals[0] && <p className="truncate text-[12px] text-text-2">Dernier signalement : {signals[0].reason}{signals[0].place && ` · ${signals[0].place}`} · {formatDateTime(signals[0].createdAt)} · {signals[0].status}</p>}
                    </div>
                    {signals.length > 0 && <Badge tone="warn">{plural(signals.length, "signalement")}</Badge>}
                    {v.status && <Badge tone={v.status === "En règle" ? "neutral" : "danger"}>{v.status}</Badge>}
                    <Link href={vehicleHref(v.plate)} className="btn btn-ghost h-9 shrink-0"><Folder aria-hidden className="size-4" /> Dossier</Link>
                    {v.ownerId && <Link href={`/police/citizens/${v.ownerId}?tab=biens`} aria-label="Ouvrir la fiche du propriétaire" title="Ouvrir la fiche du propriétaire" className={iconBtn}><ArrowUpRight aria-hidden className="size-4" /></Link>}
                    <Remove file={file.id} item={v.id} label="Retirer du dossier" />
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty icon={Car}>Aucun véhicule lié. Ceux des membres du dossier, puis ceux signalés par la Traffic Division, sont proposés en premier.</Empty>
          )}
        </section>
      )}

      {tab === "armes" && (
        <section className="space-y-4">
          <LinkPicker
            file={file.id}
            what="weapon"
            placeholder="Numéro de série, modèle ou propriétaire..."
            empty="Aucune arme à lier."
            items={weapons
              .filter((w) => !weaponIds.includes(w.id))
              .sort((x, y) => Number(owned(y.ownerId)) - Number(owned(x.ownerId)))
              .map((w) => ({ id: w.id, title: `${w.serial} · ${w.model}`, sub: `${ownerLabel(w.ownerId)} · ${w.status}` }))}
          />
          {weaponIds.length ? (
            <ul className="divide-y divide-line card">
              {weaponIds.map((wid) => {
                const w = weapons.find((x) => x.id === wid);
                if (!w) return null;
                const by = added(wid);
                return (
                  <li key={wid} className="flex items-center gap-3 px-4 py-3">
                    <Crosshair aria-hidden className="size-4 shrink-0 text-accent-ink" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium"><span className="tabular">{w.serial}</span> · {w.model}</p>
                      <p className="text-[12px] text-text-3">{w.ownerId ? `Propriétaire : ${dir.citizenName(w.ownerId)}` : "Sans propriétaire"}{by && ` · Ajouté par ${dir.agentName(by.by)}`}</p>
                    </div>
                    <Badge tone={w.status === "Déclarée" ? "neutral" : "danger"}>{w.status}</Badge>
                    {w.ownerId && <Link href={`/police/citizens/${w.ownerId}?tab=biens`} aria-label="Ouvrir la fiche du propriétaire" title="Ouvrir la fiche du propriétaire" className={iconBtn}><ArrowUpRight aria-hidden className="size-4" /></Link>}
                    <Remove file={file.id} item={wid} label="Retirer du dossier" />
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty icon={Crosshair}>Aucune arme liée. Celles des membres du dossier sont proposées en premier.</Empty>
          )}
        </section>
      )}

      {tab === "rapports" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <p className="flex-1 text-[13px] text-text-2">Rapports Metro reliés au dossier : filatures, surveillances, renseignements, rapports scientifiques, descentes…</p>
            <Link href={`/police/enquete/rapports/nouveau?pole=c&type=ci-scientifique&dossier=${file.id}`} className="btn btn-ghost"><FlaskConical aria-hidden className="size-4" /> Rapport scientifique</Link>
            <Link href={`/police/enquete/rapports/nouveau?pole=c&dossier=${file.id}`} className="btn btn-primary"><FilePlus2 aria-hidden className="size-4" /> Nouveau rapport</Link>
          </div>
          {fileReports.length ? (
            <ul className="divide-y divide-line card">
              {fileReports.map((r) => (
                <li key={r.id}>
                  <Link href={`/police/enquete/rapports/${r.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-hover">
                    <span className="tabular w-28 shrink-0 text-[13px] text-text-3">{r.number}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{r.title}</span>
                      <span className="block truncate text-[12px] text-text-3">{reportType(r.type)?.label} · {platoon(r.pole)?.name} · {shownDate(r.date)} · {dir.agentName(r.createdBy)}</span>
                    </span>
                    <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={FileText}>Aucun rapport lié. Un rapport se relie au dossier depuis son formulaire.</Empty>
          )}
        </section>
      )}

      {tab === "membres" && (
        <section className="space-y-4">
          <div className="max-w-md">
            <MemberSearch file={file.id} citizens={dir.citizens.filter((c) => !inFile.has(c.id)).map((c) => ({ id: c.id, name: fullName(c) }))} />
          </div>
          {file.members.length ? (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {file.members.map((m) => {
                const c = dir.citizen(m.citizenId);
                if (!c) return null;
                const g = groups.find((x) => x.members.some((y) => y.citizenId === c.id)) ?? group;
                const photo = m.photo ?? c.photo;
                return (
                  <li key={m.citizenId} className="card overflow-hidden">
                    <div className="flex items-center gap-3 px-4 py-3">
                      <Avatar name={fullName(c)} photo={c.photo} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold">{fullName(c)}</p>
                        {g && (
                          <p className="flex items-center gap-1.5 text-[12px] text-text-3">
                            <span aria-hidden className="size-2 rounded-full" style={{ background: g.color }} />
                            {g.name}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="aspect-[4/3] bg-raised">
                      {photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photo} alt={`Photo de ${fullName(c)}`} className="size-full object-cover" />
                      ) : (
                        <div className="grid size-full place-items-center text-[12.5px] text-text-3">Aucune photo</div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 px-3 py-2">
                      <span className="min-w-0 flex-1 truncate text-[12px] text-text-3">Ajouté par {dir.agentName(m.by)}</span>
                      <Link href={`/police/citizens/${c.id}`} aria-label="Ouvrir la fiche citoyen" title="Ouvrir la fiche citoyen" className={iconBtn}>
                        <ArrowUpRight aria-hidden className="size-4" />
                      </Link>
                      <MemberPhoto file={file.id} citizen={c.id} hasPhoto={!!m.photo} />
                      <Remove file={file.id} item={c.id} label="Retirer du dossier" icon="user" />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty icon={Folder}>Aucun membre dans ce dossier.</Empty>
          )}
        </section>
      )}

      {tab === "documents" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <p className="flex-1 text-[13px] text-text-2">{plural(file.documents.length, "document")} libre{file.documents.length > 1 ? "s" : ""} dans ce dossier.</p>
            <DocumentForm file={file.id} fileName={file.name} />
          </div>
          {file.documents.length ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {file.documents.map((d) => (
                <li key={d.id} className="card flex items-start gap-3 px-4 py-3 md:has-[[data-open]]:col-span-2">
                  <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-ink" />
                  <div className="min-w-0 flex-1">
                    {/* Le document se lit dans la carte, qui s'élargit : pas de fenêtre pop-up */}
                    <Reveal
                      label={`Lire ${d.title}`}
                      triggerClass="block w-full text-left"
                      className="mt-3 border-t border-line pt-3"
                      trigger={
                        <>
                          <span className="block truncate text-[14px] font-medium hover:underline">{d.title}</span>
                          <span className="mt-0.5 block text-[12px] text-text-3">{d.category ?? "Document libre"} · {dir.agentName(d.by)} · {formatDateTime(d.at)}</span>
                          <span className="mt-1.5 line-clamp-2 block text-[12.5px] text-text-2">{d.text}</span>
                        </>
                      }
                    >
                      {d.html ? <div className="rich text-[13.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: sanitizeHtml(d.html) }} /> : <p className="text-[13.5px] whitespace-pre-line text-text-2">{d.text}</p>}
                    </Reveal>
                  </div>
                  <Remove file={file.id} item={d.id} label={`Supprimer ${d.title}`} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={FileText}>Aucun document libre</Empty>
          )}
        </section>
      )}

      {tab === "photos" && (
        <section className="space-y-4">
          <p className="text-[13px] text-text-2">
            {group
              ? `Les photos sont automatiquement ajoutées lorsqu'une photo preuve est liée au groupuscule ${group.name}.`
              : "Les photos sont automatiquement ajoutées lorsqu'une photo preuve est liée au groupuscule du dossier (même nom que le dossier)."}
          </p>
          {photos.length ? (
            <ZoomArea>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {photos.map((p) => (
                <li key={p.id} className="card overflow-hidden">
                  <ImageZoom src={p.data} alt={p.title ?? "Photo du dossier"} className="aspect-square w-full object-cover" />
                  <div className="flex items-center gap-1 px-2.5 py-2">
                    <span className="min-w-0 flex-1 truncate text-[12.5px]">{p.title ?? "Photo"}</span>
                    {p.own && <Remove file={file.id} item={p.id} label="Retirer la photo" />}
                  </div>
                </li>
              ))}
            </ul>
            </ZoomArea>
          ) : (
            <Empty icon={Folder}>Aucune photo</Empty>
          )}
        </section>
      )}

      {tab === "incidents" && (
        <section className="space-y-4">
          <LinkPicker
            file={file.id}
            what="incident"
            placeholder="Filtrer les incidents actifs..."
            empty="Aucun incident actif à lier."
            items={incidents.filter((i) => !i.closedAt && !file.incidentIds.includes(i.id)).map((i) => ({ id: i.id, title: incidentTitle(i, groups), sub: `${i.location} · ${formatDateTime(i.openedAt)}` }))}
          />
          {file.incidentIds.length ? (
            <ul className="divide-y divide-line card">
              {file.incidentIds.map((iid) => {
                const i = incidents.find((x) => x.id === iid);
                if (!i) return null;
                const title = incidentTitle(i, groups);
                const by = added(iid);
                return (
                  <li key={iid} className="flex items-center gap-3 px-4 py-3">
                    <TriangleAlert aria-hidden className="size-4 shrink-0 text-warn" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium">{title}</p>
                      {by && <p className="text-[12px] text-text-3">{by.auto ? `Ajouté automatiquement (groupuscule revendiqué) · ${dir.agentName(by.by)}` : `Ajouté par ${dir.agentName(by.by)}`}</p>}
                    </div>
                    {i.closedAt ? <Badge>Clôturé</Badge> : <Badge tone="danger">En cours</Badge>}
                    <Link href={`/police/incidents/${i.id}`} aria-label="Ouvrir l'incident" title="Ouvrir l'incident" className={iconBtn}>
                      <ArrowUpRight aria-hidden className="size-4" />
                    </Link>
                    <CopyButton value={title} label="Copier le titre" />
                    <Remove file={file.id} item={iid} label="Retirer du dossier" />
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty icon={TriangleAlert}>Aucun incident lié</Empty>
          )}
        </section>
      )}

      {tab === "interrogatoires" && (
        <section className="space-y-4">
          <LinkPicker
            file={file.id}
            what="statement"
            placeholder="Filtrer par citoyen ou motif..."
            empty="Aucun interrogatoire à lier."
            items={interrogations.filter((s) => !file.statementIds.includes(s.id)).map((s) => ({ id: s.id, title: s.summary.slice(0, 120), sub: dir.citizenName(s.citizenId) }))}
          />
          {file.statementIds.length ? (
            <ul className="divide-y divide-line card">
              {file.statementIds.map((sid) => {
                const s = statements.find((x) => x.id === sid);
                if (!s) return null;
                const by = added(sid);
                return (
                  <li key={sid} className="flex items-start gap-3 px-4 py-3">
                    <MessageSquare aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-ink" />
                    <div className="min-w-0 flex-1">
                      <Link href={`/police/citizens/${s.citizenId}`} className="text-[13.5px] font-medium hover:underline">{dir.citizenName(s.citizenId)}</Link>
                      <p className="mt-0.5 line-clamp-2 text-[13px] text-text-2">{s.summary}</p>
                      <p className="mt-0.5 text-[12px] text-text-3">{formatDateTime(s.date)}{by && ` · Ajouté par ${dir.agentName(by.by)}`}</p>
                    </div>
                    <Remove file={file.id} item={sid} label="Retirer l'interrogatoire" />
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty icon={MessageSquare}>Aucun interrogatoire lié</Empty>
          )}
        </section>
      )}
    </>
  );
}
