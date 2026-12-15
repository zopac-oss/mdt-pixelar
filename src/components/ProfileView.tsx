import { Avatar, Badge, Panel } from "@/components/ui";

export type Profile = {
  name: string;
  matricule: string;
  grade: string;
  service: string;
  status?: string;
  roles: string[];
  divisions: { name: string; co: boolean }[];
  trainings: string[];
  mentoring: string[];
  photo?: string;
  career: { date: string; text: string }[];
};

/** Fiche profil agent : grade, rôles, divisions, formations, parcours. */
export function ProfileView({ p, actions, avatar }: { p: Profile; actions?: React.ReactNode; avatar?: React.ReactNode }) {
  return (
    <>
      <header className="mb-6 flex flex-wrap items-center gap-4">
        {avatar ?? <Avatar name={p.name} photo={p.photo} size={64} />}
        <div className="min-w-0 flex-1">
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">{p.matricule} | {p.name}</h1>
          <p className="mt-1 text-[13.5px] text-text-2">{p.grade} · {p.service}</p>
          {p.roles.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {p.roles.map((r) => (
                <Badge key={r} tone="accent">{r}</Badge>
              ))}
            </div>
          )}
        </div>
        {actions}
        {p.status && <Badge tone={p.status === "Actif" ? "ok" : "danger"}>{p.status}</Badge>}
      </header>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title="Divisions">
            {p.divisions.length ? (
              <ul className="divide-y divide-line">
                {p.divisions.map((d) => (
                  <li key={d.name} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[13.5px]">
                    {d.name}
                    {d.co && <Badge tone="warn">Commanding Officer</Badge>}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty text="Aucune division." />
            )}
          </Panel>
          <Panel title="Formations validées">
            <Chips items={p.trainings} empty="Aucune formation validée." />
          </Panel>
          <Panel title="Encadrement">
            <Chips items={p.mentoring} empty="Aucun rôle d'encadrement." />
          </Panel>
        </div>
        <Panel title="Parcours">
          {p.career.length ? (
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
          ) : (
            <Empty text="Rien pour l'instant." />
          )}
        </Panel>
      </div>
    </>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="px-5 py-6 text-center text-[13.5px] text-text-3">{text}</p>;
}

function Chips({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <Empty text={empty} />;
  return (
    <ul className="flex flex-wrap gap-2 px-5 py-4">
      {items.map((i) => (
        <li key={i} className="rounded-md bg-raised px-2.5 py-1 text-[13px]">{i}</li>
      ))}
    </ul>
  );
}
