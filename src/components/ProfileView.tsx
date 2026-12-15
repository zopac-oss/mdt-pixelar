import { Avatar, Badge, Panel } from "@/components/ui";

export type Profile = {
  name: string;
  matricule: string;
  grade: string;
  service: string;
  division?: string;
  status?: string;
  accreditations: string[];
  trainings: string[];
  weapons: string[];
  career: { date: string; text: string }[];
};

/** Fiche profil agent : identité, accréditations, parcours. */
export function ProfileView({ p }: { p: Profile }) {
  return (
    <>
      <header className="mb-6 flex flex-wrap items-center gap-4">
        <Avatar name={p.name} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">{p.matricule} | {p.name}</h1>
          <p className="mt-1 text-[13.5px] text-text-2">{p.grade} · {p.service}{p.division ? ` · ${p.division}` : ""}</p>
        </div>
        {p.status && <Badge tone={p.status === "Actif" ? "ok" : "danger"}>{p.status}</Badge>}
      </header>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title="Accréditations">
            <List items={p.accreditations} empty="Aucune accréditation." />
          </Panel>
          <Panel title="Formations validées">
            <List items={p.trainings} empty="Aucune formation validée." />
          </Panel>
          <Panel title="Armes de dotation">
            <List items={p.weapons} empty="Aucune arme de dotation." />
          </Panel>
        </div>
        <Panel title="Parcours">
          <ol className="relative px-5 py-4">
            {p.career.map((c, i) => (
              <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
                {i < p.career.length - 1 && <span aria-hidden className="absolute top-3 bottom-0 left-[5px] w-px bg-line-strong" />}
                <span aria-hidden className={i === 0 ? "relative mt-1.5 size-[11px] shrink-0 rounded-full bg-accent" : "relative mt-1.5 size-[11px] shrink-0 rounded-full border border-line-strong bg-panel"} />
                <div>
                  <p className="text-[13.5px] font-medium">{c.text}</p>
                  <p className="tabular text-[12.5px] text-text-3">{c.date}</p>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </>
  );
}

function List({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="px-5 py-6 text-center text-[13.5px] text-text-3">{empty}</p>;
  return (
    <ul className="flex flex-wrap gap-2 px-5 py-4">
      {items.map((i) => (
        <li key={i}><Badge tone="accent">{i}</Badge></li>
      ))}
    </ul>
  );
}
