import type { Metadata } from "next";
import Link from "next/link";
import { FolderOpen } from "lucide-react";
import { directory, listFiles, listGroups, listSimple } from "@/lib/data";
import { getMe } from "@/lib/me";
import { cn } from "@/lib/cn";
import { NewFileForm } from "./FileForms";
import { FileCard } from "./FileCard";
import { canOpenFile, fileGroup, filePhotos } from "./model";
import { MetroTitle } from "../MetroTitle";

export const metadata: Metadata = { title: "Dossiers d'enquête" };

export default async function FilesPage({ searchParams }: PageProps<"/police/enquete/dossiers">) {
  const f = String((await searchParams).f ?? "");
  const [all, groups, evidence, me, dir] = await Promise.all([listFiles(), listGroups(), listSimple("evidence"), getMe(), directory()]);
  const mine = all.filter((x) => canOpenFile(me, x));
  const filters = [
    { key: "", label: "Tous", n: mine.length },
    { key: "ouverts", label: "Ouverts", n: mine.filter((x) => x.status === "Ouvert").length },
    { key: "confidentiels", label: "Confidentiels", n: mine.filter((x) => x.confidential).length },
  ];
  const shown = mine.filter((x) => (f === "ouverts" ? x.status === "Ouvert" : f === "confidentiels" ? x.confidential : true));
  return (
    <>
      <MetroTitle icon={FolderOpen} tone="warn" title="Dossiers d'enquête" count={mine.length} description="Affiche uniquement les dossiers auxquels vous avez accès" actions={<NewFileForm />} />
      <nav aria-label="Filtrer les dossiers" className="mb-4 flex flex-wrap gap-1.5">
        {filters.map((x) => (
          <Link
            key={x.key}
            href={x.key ? `?f=${x.key}` : "?"}
            aria-current={f === x.key ? "page" : undefined}
            className={cn("flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] text-text-2 hover:bg-hover", f === x.key ? "border-accent bg-accent-soft font-medium text-text" : "border-line")}
          >
            {x.label}
            <span className="tabular text-[12px] text-text-3">({x.n})</span>
          </Link>
        ))}
      </nav>
      {shown.length ? (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((x) => {
            const g = fileGroup(x, groups);
            return (
              <li key={x.id}>
                <FileCard file={x} type={g?.type ?? (x.type !== "Autre" ? x.type : undefined)} photos={filePhotos(x, g, evidence).length} lead={dir.agentName(x.leadId)} />
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="card px-6 py-10 text-center text-[13.5px] text-text-2">{mine.length ? "Aucun dossier pour ce filtre." : "Aucun dossier. Créez le premier avec « Nouveau dossier »."}</div>
      )}
    </>
  );
}
