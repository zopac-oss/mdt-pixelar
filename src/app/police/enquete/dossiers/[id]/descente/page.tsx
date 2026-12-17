import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer, Send } from "lucide-react";
import { formatDate, formatDateTime, getFile } from "@/lib/data";
import { getMe } from "@/lib/me";
import { BackLink } from "@/components/ui";
import { canOpenFile } from "../../model";
import { raidAuto } from "../../raid-data";
import { RaidForm } from "../../RaidForm";

export const metadata: Metadata = { title: "Dossier de descente" };

const none = <span className="text-text-3">Rien dans le dossier pour l&apos;instant.</span>;

export default async function RaidPage({ params }: PageProps<"/police/enquete/dossiers/[id]/descente">) {
  const { id } = await params;
  const [file, me] = await Promise.all([getFile(id), getMe()]);
  if (!file || !canOpenFile(me, file)) notFound();
  const auto = await raidAuto(file);
  const values = file.raid?.fields ?? {};
  const defaults: Record<string, string> = {
    title: "Dossier d'enquête et de descente",
    target: auto.group?.name ?? file.name,
    date: formatDate(new Date().toISOString()).replace(/\//g, " / "),
    place: "Poste de Police Mission Row",
    housing: auto.people.map((p) => `${p.name} : `).join("\n"),
    weaponsTable: auto.people.map((p) => `Armes saisies de ${p.name} : `).join("\n"),
  };
  const list = (items: string[]) => (items.length ? <ul className="space-y-0.5">{items.map((x, i) => <li key={i}>⇒ {x}</li>)}</ul> : none);
  const autos = {
    rico: (
      <p>
        Loi RICO applicable aux groupuscules : <b className="text-text">{auto.group?.name ?? "aucun groupuscule relié au dossier"}</b>
      </p>
    ),
    incidents: list(auto.incidents.map((i) => i.title)),
    vehicles: list(auto.vehicles),
    people: list(auto.people.map((p) => p.name)),
    photos: auto.photos.length ? <p>{auto.photos.length} photo{auto.photos.length > 1 ? "s" : ""} du dossier, ajoutées à l&apos;impression.</p> : none,
    documents: list(auto.documents.map((d) => `${d.title} (${d.category})`)),
    records: list(auto.records.map((r) => `Casier judiciaire de ${r.name} : ${r.count} condamnation${r.count > 1 ? "s" : ""}`)),
    statements: list(auto.statements.map((s) => `${s.who} · ${formatDateTime(s.date)}`)),
    articles: auto.articles.length ? list(auto.articles.map((a) => (a.charge ? `${a.charge.ref ?? a.charge.code} - ${a.charge.label}${a.count > 1 ? ` x${a.count}` : ""}` : `${a.line} (introuvable dans le Code pénal)`))) : <span className="text-text-3">Rempli à partir des chefs d&apos;accusation enregistrés.</span>,
  };
  return (
    <div className="mx-auto max-w-[980px]">
      <BackLink href={`/police/enquete/dossiers/${file.id}`}>{file.name}</BackLink>
      <header className="mb-5 flex flex-wrap items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/metro.png" alt="" width={56} height={56} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] font-semibold tracking-tight">Dossier d&apos;enquête et de descente</h1>
          <p className="mt-0.5 text-[13px] text-text-2">
            Metropolitan Division · {file.name}
            {file.raid && ` · enregistré le ${formatDateTime(file.raid.updatedAt)} par ${auto.dir.agentName(file.raid.updatedBy)}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/police/enquete/dossiers/${file.id}/descente/imprimer?discord=1`} className="btn btn-ghost">
            <Send aria-hidden className="size-4" /> Envoyer sur Discord
          </Link>
          <Link href={`/police/enquete/dossiers/${file.id}/descente/imprimer`} className="btn btn-primary">
            <Printer aria-hidden className="size-4" /> Imprimer ou PDF
          </Link>
        </div>
      </header>
      <p className="mb-4 text-[13px] text-text-3">Les rubriques en pointillés se remplissent seules avec les membres, incidents, photos, documents et interrogatoires du dossier. Une rubrique vide sort « N/A » à l&apos;impression.</p>
      <RaidForm file={file.id} values={values} defaults={defaults} autos={autos} />
    </div>
  );
}
