import Link from "next/link";
import { platoon, type PoleSlug } from "../poles/platoons";
import { commonTypes, ownTypes, type ReportType } from "./types";

/** Choix du modèle : rapports propres au Platoon, puis rapports communs à tous les Platoons, avec leur utilité. */
export function TypeList({ pole, href, bare }: { pole: PoleSlug; href: (t: ReportType) => string; bare?: boolean }) {
  const p = platoon(pole)!;
  const groups = [
    { title: `Propres au ${p.name}`, color: p.color, types: ownTypes(pole) },
    { title: "Communs à tous les Platoons", color: undefined, types: commonTypes() },
  ];
  return (
    <div className={bare ? "space-y-4 px-5 pb-5" : "space-y-5"}>
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className="mb-2 flex items-center gap-2 text-[12px] font-semibold tracking-wide text-text-2 uppercase">
            <span aria-hidden className="size-2 rounded-full" style={{ background: g.color ?? "var(--text-3)" }} />
            {g.title}
          </h2>
          <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {g.types.map((t) => (
              <li key={t.id}>
                <Link href={href(t)} className="flex h-full flex-col rounded-[var(--radius-sm)] border border-line border-l-[3px] bg-panel px-3.5 py-2.5 transition-colors duration-150 hover:bg-hover" style={{ borderLeftColor: g.color ?? "var(--line-strong)" }}>
                  <span className="text-[13.5px] font-semibold">{t.label}</span>
                  <span className="mt-0.5 text-[12.5px] text-text-2">{t.purpose}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
