import Link from "next/link";
import { platoon, type PoleSlug } from "../poles/platoons";
import { commonTypes, ownTypes, type ReportType } from "./types";

/** Choix du modèle : rapports propres au Platoon, puis rapports communs à tous les Platoons, avec leur utilité. */
export function TypeList({ pole, href, bare }: { pole: PoleSlug; href: (t: ReportType) => string; bare?: boolean }) {
  const p = platoon(pole)!;
  const groups = [
    { title: `Rapports propres au ${p.name}`, hint: `Réservés au ${p.unit}.`, types: ownTypes(pole) },
    { title: "Rapports communs à tous les Platoons", hint: "Les mêmes modèles pour chaque Platoon.", types: commonTypes() },
  ];
  return (
    <div className={bare ? "space-y-4 px-5 pb-5" : "space-y-6"}>
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className="text-[14px] font-semibold">{g.title}</h2>
          <p className="mb-2.5 text-[12.5px] text-text-3">{g.hint}</p>
          <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {g.types.map((t) => (
              <li key={t.id}>
                <Link href={href(t)} className="flex h-full flex-col rounded-[var(--radius)] border border-line bg-panel px-4 py-3 transition-colors duration-150 hover:border-accent hover:bg-hover">
                  <span className="text-[14px] font-semibold">{t.label}</span>
                  <span className="mt-1 text-[12.5px] leading-relaxed text-text-2">{t.purpose}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
