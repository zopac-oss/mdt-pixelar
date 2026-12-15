import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock, X } from "lucide-react";
import { directory, formatDateTime, fullName, getFile, listGroups, listIncidents, listStatements } from "@/lib/data";
import { getMe, isHighRank } from "@/lib/me";
import { Avatar, Badge, Empty, Panel } from "@/components/ui";
import { cn } from "@/lib/cn";
import { AccessForm, DocumentForm, LinkForm, MemberForm, PhotoForm } from "../FileForms";
import { unlinkFileItem } from "../actions";
import { canOpenFile } from "../model";

export const metadata: Metadata = { title: "Dossier d'enquête" };

const TABS = [
  { key: "membres", label: "Membres" },
  { key: "documents", label: "Documents" },
  { key: "photos", label: "Photos" },
  { key: "incidents", label: "Incidents" },
  { key: "interrogatoires", label: "Interrogatoires" },
] as const;

function Remove({ file, item, label }: { file: string; item: string; label: string }) {
  return (
    <form action={unlinkFileItem}>
      <input type="hidden" name="file" value={file} />
      <input type="hidden" name="item" value={item} />
      <button type="submit" aria-label={label} title={label} className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
        <X aria-hidden className="size-3.5" />
      </button>
    </form>
  );
}

export default async function FilePage({ params, searchParams }: PageProps<"/police/enquete/dossiers/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "membres";
  const [file, me, dir, groups, incidents, statements] = await Promise.all([getFile(id), getMe(), directory(), listGroups(), listIncidents(), listStatements()]);
  if (!file || !canOpenFile(me, file)) notFound();
  const group = groups.find((g) => g.id === file.groupId);
  const owner = !!me && (file.createdBy === me.username || isHighRank(me));
  const count = { membres: file.members.length, documents: file.documents.length, photos: file.photos.length, incidents: file.incidentIds.length, interrogatoires: file.statementIds.length };
  const inFile = new Set(file.members.map((m) => m.citizenId));

  return (
    <>
      <Link href="/police/enquete/dossiers" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-text-3 hover:text-text">
        <ArrowLeft aria-hidden className="size-4" /> Dossiers d&apos;enquête
      </Link>
      <header className="mb-5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[22px] font-semibold tracking-tight">{file.name}</h1>
          <Badge>{file.type}</Badge>
          <Badge tone={file.status === "Ouvert" ? "ok" : "neutral"}>{file.status}</Badge>
          {file.confidential && (
            <Badge tone="warn">
              <Lock aria-hidden className="size-3" /> Confidentiel
            </Badge>
          )}
        </div>
        <p className="mt-1 text-[13px] text-text-3">
          Créé par {dir.agentName(file.createdBy)} le {formatDateTime(file.createdAt)}
          {file.confidential && ` · ${file.allowed.length} agent${file.allowed.length > 1 ? "s" : ""} autorisé${file.allowed.length > 1 ? "s" : ""}`}
          {group && ` · ${group.name}`}
        </p>
        {file.summary && <p className="mt-3 max-w-3xl text-[13.5px] whitespace-pre-line text-text-2">{file.summary}</p>}
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <nav aria-label="Parties du dossier" className="mb-4 flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]">
            {TABS.map((t) => (
              <Link
                key={t.key}
                href={`?tab=${t.key}`}
                aria-current={tab === t.key ? "page" : undefined}
                className={cn("-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-[13.5px] text-text-2 hover:text-text", tab === t.key ? "border-accent font-medium text-text" : "border-transparent")}
              >
                {t.label}
                <span className="tabular text-[12px] text-text-3">{count[t.key]}</span>
              </Link>
            ))}
          </nav>

          {tab === "membres" && (
            <Panel>
              <MemberForm file={file.id} citizens={dir.citizens.filter((c) => !inFile.has(c.id)).map((c) => ({ id: c.id, name: fullName(c) }))} />
              {file.members.length ? (
                <ul className="grid gap-3 p-5 sm:grid-cols-2">
                  {file.members.map((m) => {
                    const c = dir.citizen(m.citizenId);
                    if (!c) return null;
                    return (
                      <li key={m.citizenId} className="flex items-center gap-3 rounded-[var(--radius)] border border-line p-3">
                        <Avatar name={fullName(c)} photo={c.photo} size={44} />
                        <Link href={`/police/citizens/${c.id}`} className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium hover:underline">{fullName(c)}</span>
                          {m.note && <span className="block text-[12.5px] text-text-2">{m.note}</span>}
                          <span className="block text-[12px] text-text-3">Ajouté par {dir.agentName(m.by)}</span>
                        </Link>
                        <Remove file={file.id} item={m.citizenId} label={`Retirer ${fullName(c)}`} />
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <Empty>Aucun membre.</Empty>
              )}
            </Panel>
          )}

          {tab === "documents" && (
            <Panel>
              <DocumentForm file={file.id} />
              {file.documents.length ? (
                <ul className="divide-y divide-line">
                  {file.documents.map((d) => (
                    <li key={d.id} className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <p className="flex-1 text-[14px] font-medium">{d.title}</p>
                        <Remove file={file.id} item={d.id} label={`Retirer ${d.title}`} />
                      </div>
                      <p className="mt-1 text-[13.5px] whitespace-pre-line text-text-2">{d.text}</p>
                      <p className="mt-1.5 text-[12px] text-text-3">{dir.agentName(d.by)} · {formatDateTime(d.at)}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>Aucun document.</Empty>
              )}
            </Panel>
          )}

          {tab === "photos" && (
            <Panel>
              <PhotoForm file={file.id} />
              {file.photos.length ? (
                <ul className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 lg:grid-cols-4">
                  {file.photos.map((p) => (
                    <li key={p.id} className="group relative overflow-hidden rounded-[var(--radius)] border border-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.data} alt={p.caption ?? "Photo du dossier"} className="aspect-square w-full object-cover" />
                      <div className="flex items-start gap-1 px-2.5 py-2">
                        <span className="min-w-0 flex-1 text-[12px] text-text-2">{p.caption ?? dir.agentName(p.by)}</span>
                        <Remove file={file.id} item={p.id} label="Retirer la photo" />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>Aucune photo.</Empty>
              )}
            </Panel>
          )}

          {tab === "incidents" && (
            <Panel>
              <LinkForm file={file.id} what="incident" options={incidents.filter((i) => !file.incidentIds.includes(i.id)).map((i) => ({ id: i.id, name: `${i.title} · ${i.location}` }))} />
              {file.incidentIds.length ? (
                <ul className="divide-y divide-line">
                  {file.incidentIds.map((iid) => {
                    const i = incidents.find((x) => x.id === iid);
                    if (!i) return null;
                    return (
                      <li key={iid} className="flex items-center gap-3 px-5 py-3 text-[13.5px]">
                        <Link href={`/police/incidents/${i.id}`} className="min-w-0 flex-1 hover:underline">{i.title}</Link>
                        <span className="text-text-3">{i.location} · {formatDateTime(i.openedAt)}</span>
                        <Remove file={file.id} item={iid} label={`Retirer ${i.title}`} />
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <Empty>Aucun incident.</Empty>
              )}
            </Panel>
          )}

          {tab === "interrogatoires" && (
            <Panel>
              <LinkForm
                file={file.id}
                what="statement"
                options={statements.filter((s) => s.kind === "Interrogatoire" && !file.statementIds.includes(s.id)).map((s) => ({ id: s.id, name: `${dir.citizenName(s.citizenId)} · ${s.date.slice(0, 10)}` }))}
              />
              {file.statementIds.length ? (
                <ul className="divide-y divide-line">
                  {file.statementIds.map((sid) => {
                    const s = statements.find((x) => x.id === sid);
                    if (!s) return null;
                    return (
                      <li key={sid} className="px-5 py-3.5">
                        <div className="flex items-center gap-3 text-[13.5px]">
                          <Link href={`/police/citizens/${s.citizenId}`} className="flex-1 font-medium hover:underline">{dir.citizenName(s.citizenId)}</Link>
                          <span className="text-[12.5px] text-text-3">{dir.agentName(s.agentId)}</span>
                          <Remove file={file.id} item={sid} label="Retirer l'interrogatoire" />
                        </div>
                        <p className="mt-1 line-clamp-3 text-[13px] text-text-2">{s.summary}</p>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <Empty>Aucun interrogatoire.</Empty>
              )}
            </Panel>
          )}
        </div>

        <div className="space-y-5">
          {owner && (
            <Panel title="Accès">
              <AccessForm file={file.id} status={file.status} confidential={file.confidential} agents={dir.agents.filter((a) => !file.allowed.includes(a.id) && a.id !== file.createdBy).map((a) => ({ id: a.id, name: `${a.matricule} | ${fullName(a)}` }))} />
            </Panel>
          )}
          <Panel title="Agents autorisés">
            {file.allowed.length ? (
              <ul className="divide-y divide-line">
                {file.allowed.map((aid) => (
                  <li key={aid} className="flex items-center gap-2 px-5 py-2.5 text-[13.5px]">
                    <span className="flex-1">{dir.agentName(aid)}</span>
                    {owner && <Remove file={file.id} item={aid} label={`Retirer ${dir.agentName(aid)}`} />}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>{file.confidential ? "Seul l'auteur et le Command Staff y ont accès." : "Dossier visible par toute la Metro."}</Empty>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
