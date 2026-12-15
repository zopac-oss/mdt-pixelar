import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { listFiles, listGroups } from "@/lib/data";
import { getMe } from "@/lib/me";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { cn } from "@/lib/cn";
import { NewFileForm } from "./FileForms";
import { canOpenFile } from "./model";

export const metadata: Metadata = { title: "Dossiers d'enquête" };

const FILTERS = [
  { key: "", label: "Tous" },
  { key: "ouverts", label: "Ouverts" },
  { key: "confidentiels", label: "Confidentiels" },
  { key: "clos", label: "Clos" },
];

const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;

export default async function FilesPage({ searchParams }: PageProps<"/police/enquete/dossiers">) {
  const f = String((await searchParams).f ?? "");
  const [all, groups, me] = await Promise.all([listFiles(), listGroups(), getMe()]);
  const mine = all.filter((x) => canOpenFile(me, x));
  const shown = mine.filter((x) => (f === "ouverts" ? x.status === "Ouvert" : f === "confidentiels" ? x.confidential : f === "clos" ? x.status === "Clos" : true));
  return (
    <>
      <PageHeader title="Dossiers d'enquête" description="Affiche uniquement les dossiers auxquels vous avez accès." />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <nav aria-label="Filtrer les dossiers" className="flex flex-wrap gap-1">
          {FILTERS.map((x) => (
            <Link
              key={x.key}
              href={x.key ? `?f=${x.key}` : "?"}
              aria-current={f === x.key ? "page" : undefined}
              className={cn("h-8 rounded-md px-3 text-[13px] leading-8 text-text-2 hover:bg-hover", f === x.key && "bg-raised font-medium text-text")}
            >
              {x.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto">
          <NewFileForm groups={groups.map((g) => ({ id: g.id, name: g.name }))} />
        </div>
      </div>
      {shown.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((x) => (
            <li key={x.id}>
              <Link href={`/police/enquete/dossiers/${x.id}`} className="block rounded-[var(--radius-lg)] border border-line bg-panel px-5 py-4 transition-colors duration-150 hover:border-line-strong hover:bg-raised/40">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge>{x.type}</Badge>
                  <Badge tone={x.status === "Ouvert" ? "ok" : "neutral"}>{x.status}</Badge>
                  {x.confidential && <Badge tone="warn">Confidentiel</Badge>}
                  {x.confidential && <Lock aria-label="Confidentiel" className="ml-auto size-4 text-text-3" />}
                </div>
                <p className="mt-2 text-[15px] font-semibold">{x.name}</p>
                <p className="mt-1 text-[12.5px] text-text-3">
                  {plural(x.members.length, "membre")} · {plural(x.photos.length, "photo")} · {plural(x.incidentIds.length, "incident")}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-line bg-panel">
          <Empty>{mine.length ? "Aucun dossier pour ce filtre." : "Aucun dossier. Créez le premier avec « Nouveau dossier »."}</Empty>
        </div>
      )}
    </>
  );
}
