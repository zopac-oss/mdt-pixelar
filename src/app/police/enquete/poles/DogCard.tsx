import Link from "next/link";
import { Dog } from "lucide-react";
import { Badge } from "@/components/ui";
import { ImageZoom } from "@/components/ImageZoom";
import { DOG_MISSIONS, DOG_TRAININGS, type MetroDog, type MetroReport, type VetEntry } from "../rapports/types";

/** Aptitude affichée sur la fiche : dernière visite vétérinaire, sinon statut du chien. */
export function dogState(d: MetroDog, visits: VetEntry[]) {
  if (d.status === "Retraité") return { label: "Retraité", tone: "neutral" as const };
  const last = visits.find((v) => v.dogId === d.id);
  if (last?.fitness === "Inapte") return { label: "Inapte au service", tone: "danger" as const };
  if (last?.fitness === "Apte avec restrictions") return { label: "Apte avec restrictions", tone: "warn" as const };
  if (d.status === "En formation") return { label: "En formation", tone: "warn" as const };
  return { label: "Apte au service", tone: "ok" as const };
}

export const dogReports = (d: MetroDog, reports: MetroReport[]) => {
  const own = reports.filter((r) => r.pole === "k9" && r.fields.chien === d.name);
  return { missions: own.filter((r) => DOG_MISSIONS.includes(r.type)), trainings: own.filter((r) => DOG_TRAININGS.includes(r.type)) };
};

/** Fiche cynophile : photo, identité, aptitude, compteurs (modèle fourni par Kiwis). */
export function DogCard({ dog, handler, visits, reports, href, actions }: { dog: MetroDog; handler: string; visits: VetEntry[]; reports: MetroReport[]; href?: string; actions?: React.ReactNode }) {
  const state = dogState(dog, visits);
  const { missions, trainings } = dogReports(dog, reports);
  return (
    <article className="card flex h-full flex-col p-4">
      <div className="flex gap-4">
        <div className="relative grid size-28 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-lg,16px)] border border-line bg-raised">
          {dog.photo ? (
            <ImageZoom src={dog.photo} alt={`Photo de ${dog.name}`} caption={dog.name} buttonClass="absolute inset-0 h-full cursor-zoom-in" className="size-full object-cover" />
          ) : (
            <Dog aria-hidden className="size-10 text-text-3" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[18px] font-bold tracking-wide uppercase">{href ? <Link href={href} className="hover:underline">{dog.name}</Link> : dog.name}</p>
          <p className="text-[12.5px] text-text-3">Fiche cynophile{dog.number && <> · <span className="tabular">{dog.number}</span></>}</p>
          <Badge tone={state.tone} className="mt-1">{state.label}</Badge>
          <dl className="mt-2 space-y-1 text-[13.5px]">
            <div className="truncate"><dt className="inline font-semibold">Race : </dt><dd className="inline text-text-2">{dog.breed ?? "Non renseignée"}</dd></div>
            <div className="truncate"><dt className="inline font-semibold">Maître-chien : </dt><dd className="inline text-text-2">{dog.handlerId ? handler : "À affecter"}</dd></div>
            <div className="truncate"><dt className="inline font-semibold">Spécialité : </dt><dd className="inline text-text-2">{dog.specialties.length ? dog.specialties.join(", ") : "Aucune"}</dd></div>
          </dl>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 border-t border-line pt-3">
        <div>
          <p className="text-[12.5px] text-text-3">Interventions</p>
          <p className="tabular text-[20px] font-bold">{missions.length}</p>
        </div>
        <div>
          <p className="text-[12.5px] text-text-3">Entraînements</p>
          <p className="tabular text-[20px] font-bold">{trainings.length}</p>
        </div>
      </div>
      {actions && <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-3">{actions}</div>}
    </article>
  );
}
