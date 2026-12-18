import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, FileText, FileSignature, Folder, Lock, MessageSquare, Settings2, Trash2, TriangleAlert, UserMinus, X } from "lucide-react";
import { directory, formatDateTime, fullName, getFile, listGroups, listIncidents, listSimple, listStatements } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { commands, getMe, isHighRank } from "@/lib/me";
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

export const metadata: Metadata = { title: "Dossier d'enquête" };

const TABS = [
  { key: "membres", label: "Membres" },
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
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "membres";
  const [file, me, dir, groups, incidents, statements, evidence] = await Promise.all([getFile(id), getMe(), directory(), listGroups(), listIncidents(), listStatements(), listSimple("evidence")]);
  if (!file || !canOpenFile(me, file)) notFound();
  const group = fileGroup(file, groups);
  const photos = filePhotos(file, group, evidence);
  const owner = !!me && (file.createdBy === me.username || isHighRank(me));
  const interrogations = statements.filter((s) => s.kind === "Interrogatoire");
  const count = { membres: file.members.length, documents: file.documents.length, photos: photos.length, incidents: file.incidentIds.length, interrogatoires: file.statementIds.length };
  const inFile = new Set(file.members.map((m) => m.citizenId));
  const added = (itemId: string) => file.links?.[itemId];
  const type = group?.type ?? (file.type !== "Autre" ? file.type : undefined);

  return (
    <>
      <BackLink href="/police/enquete/dossiers">Retour aux dossiers</BackLink>
      <header className="mb-5 flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="flex items-center gap-2 text-[22px] font-semibold tracking-tight">
              <span aria-hidden className="size-3 rounded-full" style={{ background: file.color ?? "#f59e0b" }} />
              {file.name}
            </h1>
            {type && <Badge>{type}</Badge>}
            {file.confidential && <Badge tone="warn">Confidentiel</Badge>}
            {file.status === "Clos" && <Badge>Clos</Badge>}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[13px] text-text-3">
            {file.confidential && (
              <span className="inline-flex items-center gap-1">
                <Lock aria-hidden className="size-3.5" /> {plural(file.allowed.length, "agent")} autorisé{file.allowed.length > 1 ? "s" : ""}
              </span>
            )}
            <span>Créé par {dir.agentName(file.createdBy)} le {formatDateTime(file.createdAt)}</span>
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
              <p className="mt-5 mb-2 text-[12px] font-medium tracking-wide text-text-2 uppercase">Agents autorisés</p>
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

      <nav aria-label="Parties du dossier" className="mb-4 flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn("-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-[13.5px] text-text-2 hover:text-text", tab === t.key ? "border-accent font-medium text-text" : "border-transparent")}
          >
            {t.label}
            <span className="tabular rounded bg-raised px-1.5 text-[11.5px] text-text-3">{count[t.key]}</span>
          </Link>
        ))}
      </nav>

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
                      {d.html ? <div className="rich text-[13.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: d.html }} /> : <p className="text-[13.5px] whitespace-pre-line text-text-2">{d.text}</p>}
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
                      {by && <p className="text-[12px] text-text-3">Ajouté par {dir.agentName(by.by)}</p>}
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
