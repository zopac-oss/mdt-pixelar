import type { Metadata } from "next";
import { Share2 } from "lucide-react";
import { listFiles } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { MetroTitle } from "../MetroTitle";
import { FileCard } from "../dossiers/FileCard";

export const metadata: Metadata = { title: "Dossiers partagés" };

export default async function SharedFilesPage() {
  const [files, me] = await Promise.all([listFiles(), requireMe()]);
  // Partagé avec moi : je suis dans les agents autorisés d'un dossier que je n'ai pas créé
  const shared = files.filter((f) => f.allowed.includes(me.username) && f.createdBy !== me.username);
  return (
    <>
      <MetroTitle icon={Share2} title="Dossiers partagés avec moi" />
      {shared.length ? (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shared.map((f) => <li key={f.id}><FileCard file={f} /></li>)}
        </ul>
      ) : (
        <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
          <Share2 aria-hidden className="size-8 text-text-3" />
          <p className="text-[13.5px] text-text-2">Aucun dossier partagé pour le moment</p>
        </div>
      )}
    </>
  );
}
