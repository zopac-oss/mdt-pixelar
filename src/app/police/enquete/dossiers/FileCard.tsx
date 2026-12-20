import Link from "next/link";
import { Folder, Lock } from "lucide-react";
import type { MetroFile } from "@/lib/data/types";

const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;

/** Carte d'un dossier d'enquête (liste, dossiers partagés). */
export function FileCard({ file, type, photos, lead }: { file: MetroFile; type?: string; photos?: number; lead?: string }) {
  return (
    <Link href={`/police/enquete/dossiers/${file.id}`} className="block h-full card px-4 py-3.5 transition-[border-color,background-color] duration-150 hover:border-line-strong hover:bg-raised/40">
      <div className="flex items-center gap-1.5">
        {type && <span className="rounded bg-raised px-1.5 py-0.5 text-[11.5px] font-medium text-text-2">{type}</span>}
        {file.confidential ? (
          <span className="rounded bg-warn-soft px-1.5 py-0.5 text-[11.5px] font-medium text-warn">Confidentiel</span>
        ) : (
          <span className={file.status === "Ouvert" ? "rounded bg-ok-soft px-1.5 py-0.5 text-[11.5px] font-medium text-ok" : "rounded bg-raised px-1.5 py-0.5 text-[11.5px] font-medium text-text-3"}>{file.status}</span>
        )}
        {file.confidential && <Lock aria-label="Confidentiel" className="ml-auto size-3.5 text-text-3" />}
      </div>
      <p className="mt-2.5 flex items-center gap-2 text-[14.5px] font-semibold">
        <Folder aria-hidden className="size-4 shrink-0" style={{ color: file.color ?? "#f59e0b" }} />
        <span className="truncate">{file.name}</span>
      </p>
      <p className="mt-1 text-[12.5px] text-text-3">
        {plural(file.members.length, "membre")} · {plural(photos ?? file.photos.length, "photo")} · {plural(file.incidentIds.length, "incident")}
      </p>
      {lead !== undefined && <p className="mt-1 truncate text-[12.5px] text-text-3">{file.leadId ? <>Enquêteur : <span className="text-text-2">{lead}</span></> : file.status === "Ouvert" ? "À attribuer" : "Sans enquêteur"}</p>}
    </Link>
  );
}
