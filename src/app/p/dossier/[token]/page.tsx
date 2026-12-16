import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Folder } from "lucide-react";
import { directory, formatDateTime, fullName, listGroups, listIncidents, listSimple } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { list } from "@/lib/store";
import type { MetroFile } from "@/lib/data/types";
import { fileGroup, filePhotos } from "@/app/police/enquete/dossiers/model";

export const metadata: Metadata = { title: "Dossier partagé", robots: { index: false, follow: false } };

/** Lien public d'un dossier d'enquête : lecture seule, sans connexion. */
export default function PublicFilePage({ params }: PageProps<"/p/dossier/[token]">) {
  return (
    <Suspense fallback={<div className="p-10 text-center text-text-3">Chargement…</div>}>
      <PublicFile params={params} />
    </Suspense>
  );
}

async function PublicFile({ params }: Pick<PageProps<"/p/dossier/[token]">, "params">) {
  const { token } = await params;
  const file = token.length >= 20 ? (await list<MetroFile>("metro-file")).find((f) => f.publicToken === token) : undefined;
  if (!file) notFound();
  const [dir, groups, incidents, evidence] = await Promise.all([directory(), listGroups(), listIncidents(), listSimple("evidence")]);
  const group = fileGroup(file, groups);
  const photos = filePhotos(file, group, evidence);
  const h2 = "mb-3 text-[12px] font-semibold tracking-wide text-text-3 uppercase";
  return (
    <main className="mx-auto max-w-[960px] px-5 py-10">
      <p className="mb-2 text-[12px] font-medium tracking-wide text-text-3 uppercase">LSPD · Dossier d&apos;enquête partagé</p>
      <h1 className="flex items-center gap-3 text-[24px] font-semibold tracking-tight">
        <Folder aria-hidden className="size-6" style={{ color: file.color ?? "#f59e0b" }} />
        {file.name}
      </h1>
      {file.summary && <p className="mt-2 max-w-3xl text-[14px] whitespace-pre-line text-text-2">{file.summary}</p>}

      {file.members.length > 0 && (
        <section className="mt-8">
          <h2 className={h2}>Membres</h2>
          <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {file.members.map((m) => {
              const c = dir.citizen(m.citizenId);
              if (!c) return null;
              const photo = m.photo ?? c.photo;
              return (
                <li key={m.citizenId} className="card overflow-hidden">
                  {photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt={`Photo de ${fullName(c)}`} className="aspect-[4/3] w-full object-cover" />
                  )}
                  <p className="px-4 py-3 text-[14px] font-semibold">{fullName(c)}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {file.documents.length > 0 && (
        <section className="mt-8 space-y-3">
          <h2 className={h2}>Documents</h2>
          {file.documents.map((d) => (
            <article key={d.id} className="card px-5 py-4">
              <h3 className="text-[16px] font-semibold">{d.title}</h3>
              <p className="mb-3 text-[12px] text-text-3">{d.category ?? "Document libre"} · {formatDateTime(d.at)}</p>
              {d.html ? <div className="rich text-[13.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: d.html }} /> : <p className="text-[13.5px] whitespace-pre-line">{d.text}</p>}
            </article>
          ))}
        </section>
      )}

      {photos.length > 0 && (
        <section className="mt-8">
          <h2 className={h2}>Photos</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {photos.map((p) => (
              <li key={p.id} className="card overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.data} alt={p.title ?? "Photo"} className="aspect-square w-full object-cover" />
                {p.title && <p className="truncate px-2.5 py-2 text-[12.5px]">{p.title}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {file.incidentIds.length > 0 && (
        <section className="mt-8">
          <h2 className={h2}>Incidents</h2>
          <ul className="divide-y divide-line card">
            {file.incidentIds.map((iid) => {
              const i = incidents.find((x) => x.id === iid);
              return i ? <li key={iid} className="px-4 py-2.5 text-[13.5px]">{incidentTitle(i, groups)}</li> : null;
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
