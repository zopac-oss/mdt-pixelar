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

/* Couleurs du LSPD (bleu marine et or), reprises des documents officiels */
const GOLD = "#d4ad3a";

/** Fiche profil agent : grade, rôles, divisions, formations, parcours. */
export function ProfileView({ p, actions, avatar, children }: { p: Profile; actions?: React.ReactNode; avatar?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <>
      <header
        className="relative mb-5 overflow-hidden rounded-[var(--radius-lg)] border border-[#2a3a5c] p-5 sm:p-6"
        style={{ background: "linear-gradient(120deg, #1c2b47 0%, #162238 55%, #101828 100%)" }}
      >
        <span aria-hidden className="absolute inset-x-0 top-0 h-[3px]" style={{ background: GOLD }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/lspd.png" alt="" aria-hidden className="pointer-events-none absolute -right-10 -bottom-16 size-[260px] opacity-[0.09] select-none" />
        <div className="relative flex flex-wrap items-center gap-5">
          {/* Cercle or sur la photo seule (pas sur le bouton « Retirer ») */}
          <div className="self-start [&_.avatar]:!ring-[3px] [&_.avatar]:!ring-[#d4ad3a]">
            {avatar ?? <Avatar name={p.name} photo={p.photo} size={72} />}
          </div>
          <div className="min-w-[min(100%,15rem)] flex-1">
            <p className="text-[11.5px] font-semibold tracking-[0.16em] uppercase" style={{ color: GOLD }}>
              {p.service === "BCSO" ? "Blaine County Sheriff's Office" : "Los Santos Police Department"}
            </p>
            <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.015em] text-white">
              <span className="tabular text-[#afc0df]">{p.matricule}</span> | {p.name}
            </h1>
            <p className="mt-0.5 text-[14px] font-medium text-[#e6cf86]">{p.grade}</p>
            {p.roles.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {p.roles.map((r) => (
                  <Badge key={r} tone="accent">{r}</Badge>
                ))}
              </div>
            )}
          </div>
          {actions}
          {p.status && <Badge tone={p.status === "Actif" ? "ok" : "danger"}>{p.status}</Badge>}
        </div>
      </header>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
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
          {children}
        </div>
        <Panel title={<>Parcours <span className="tabular ml-1 text-[13px] font-normal text-text-3">{p.career.length}</span></>} className="lg:sticky lg:top-4">
          {p.career.length ? (
            /* Un seul bloc : on fait défiler le parcours sans descendre toute la page */
            <ol tabIndex={0} aria-label="Parcours de l'agent" className="scroll-thin max-h-[min(520px,calc(100vh-220px))] overflow-y-auto overscroll-contain px-5 pt-1 pb-4 outline-none focus-visible:ring-2 focus-visible:ring-accent">
              {p.career.map((c, i) => {
                const grade = c.text.startsWith("Grade") || c.text.startsWith("Compte créé");
                return (
                  <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
                    {i < p.career.length - 1 && <span aria-hidden className="absolute top-3 bottom-0 left-[5px] w-px bg-line-strong" />}
                    <span
                      aria-hidden
                      className="relative mt-1.5 size-[11px] shrink-0 rounded-full border"
                      style={grade ? { background: GOLD, borderColor: GOLD } : i === 0 ? { background: "var(--accent)", borderColor: "var(--accent)" } : { background: "var(--panel)", borderColor: "var(--line-strong)" }}
                    />
                    <div>
                      <p className="text-[13.5px] font-medium" style={grade ? { color: "#e6cf86" } : undefined}>{c.text}</p>
                      <p className="tabular text-[12.5px] text-text-3">{c.date}</p>
                    </div>
                  </li>
                );
              })}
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
        <li key={i} className="rounded-md border border-[#3a3420] bg-[rgba(212,173,58,0.08)] px-2.5 py-1 text-[13px] text-[#ecdba3]">{i}</li>
      ))}
    </ul>
  );
}
