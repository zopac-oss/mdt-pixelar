import Link from "next/link";
import { fullName, type Agent } from "@/lib/data";
import { Avatar } from "@/components/ui";
import { cn } from "@/lib/cn";
import { photoSrc } from "@/lib/photo";

/*
  Organigramme par grade, du plus haut au plus bas : un échelon par grade.
  LSPD : le commandement et la supervision d'abord, puis le corps des officiers, à part, puis les rookies en formation.
*/
type Tier = { label: string; grade: string; keep?: boolean };
const COMMAND: Tier[] = [
  { label: "Captain", grade: "Captain", keep: true },
  { label: "Lieutenants", grade: "Lieutenant" },
  { label: "Sergeants II", grade: "Sergeant II" },
  { label: "Sergeants I", grade: "Sergeant I" },
];
const OFFICERS: Tier[] = [
  { label: "SLO", grade: "SLO - Officier III + I" },
  { label: "Officers III", grade: "Officer III" },
  { label: "Officers II", grade: "Officer II" },
  { label: "Officers I", grade: "Officer I" },
];
/** Les rookies sont en formation : à part, hors du corps des officiers. */
const ROOKIES: Tier[] = [{ label: "Rookies", grade: "Rookie" }];
function Node({ a, big }: { a: Agent; big?: boolean }) {
  const off = a.status === "Suspendu";
  const staff = a.profile?.roles.includes("Command Staff");
  return (
    <Link
      href={`/police/organization/agents/${a.id}`}
      className={cn(
        "group flex items-center gap-2.5 rounded-[var(--radius)] border bg-panel px-3 py-2.5 text-left transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-line-strong",
        big ? "w-[250px] border-accent/50" : "w-[210px] border-line",
        off && "opacity-55",
      )}
    >
      <Avatar name={fullName(a)} photo={photoSrc("agent", a.id, a.profile?.photo)} size={big ? 40 : 32} />
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate font-medium", big ? "text-[14px]" : "text-[13px]")}>{fullName(a)}</span>
        <span className="block truncate text-[11.5px] text-text-3">
          <span className="tabular">{a.matricule}</span> · {off ? "Suspendu" : a.grade}
        </span>
        {staff && <span className="mt-1 inline-block rounded-full bg-accent-soft px-1.5 py-px text-[10.5px] font-medium text-accent-ink">Command Staff</span>}
      </span>
    </Link>
  );
}

/** Trait vertical entre deux échelons. */
const Link_ = () => <span aria-hidden className="mx-auto block h-6 w-px bg-line-strong" />;

function Tier({ label, people, big, keep }: { label: string; people: Agent[]; big?: boolean; keep?: boolean }) {
  return (
    <section aria-label={label} className="mx-auto w-fit min-w-[min(100%,280px)] max-w-full rounded-2xl border border-line bg-raised/40 px-4 pt-3 pb-4">
      <h3 className="mb-3 text-center text-[12px] font-semibold tracking-[0.08em] text-text-3 uppercase">
        {label} <span className="tabular font-normal">· {people.length}</span>
      </h3>
      {people.length ? (
        <ul className="flex flex-wrap justify-center gap-2.5">
          {people.map((a) => (
            <li key={a.id}>
              <Node a={a} big={big} />
            </li>
          ))}
        </ul>
      ) : keep ? (
        <p className="text-center text-[13px] text-text-3">Poste vacant</p>
      ) : null}
    </section>
  );
}

/** Échelons d'un même bloc, reliés par un trait ; les grades sans agent sont masqués (sauf le chef). */
function Ladder({ tiers, agents, first }: { tiers: Tier[]; agents: Agent[]; first?: boolean }) {
  const shown = tiers
    .map((t) => ({ ...t, people: agents.filter((a) => a.grade === t.grade).sort((x, y) => x.matricule.localeCompare(y.matricule, "fr", { numeric: true })) }))
    .filter((t) => t.people.length || t.keep);
  return (
    <>
      {shown.map((t, i) => (
        <div key={t.grade}>
          {i > 0 && <Link_ />}
          <Tier label={t.label} people={t.people} big={first && i === 0} keep={t.keep} />
        </div>
      ))}
    </>
  );
}

/** Corps des officiers : bloc séparé, sous le commandement. */
function OfficerCorps({ agents }: { agents: Agent[] }) {
  if (!agents.some((a) => OFFICERS.some((t) => t.grade === a.grade))) return null;
  return (
    <>
      <Link_ />
      <section aria-label="Corps des officiers" className="rounded-2xl border border-dashed border-line-strong px-3 pt-4 pb-5 sm:px-6">
        <h3 className="mb-4 text-center text-[13px] font-semibold">Corps des officiers</h3>
        <Ladder tiers={OFFICERS} agents={agents} />
      </section>
    </>
  );
}

export function OrgChart({ agents }: { agents: Agent[] }) {
  const lspd = agents;
  return (
    <div className="space-y-10">
      <div>
        <h2 className="mb-3 text-[15px] font-semibold">Los Santos Police Department</h2>
        <section aria-label="Commandement et supervision">
          <Ladder tiers={COMMAND} agents={lspd} first />
        </section>
        <OfficerCorps agents={lspd} />
        {lspd.some((a) => a.grade === "Rookie") && (
          <>
            <Link_ />
            <section aria-label="Rookies en formation" className="rounded-2xl border border-dashed border-line px-3 pt-4 pb-5 sm:px-6">
              <h3 className="mb-4 text-center text-[13px] font-semibold">Rookies en formation <span className="font-normal text-text-3">(Police Academy)</span></h3>
              <Ladder tiers={ROOKIES} agents={lspd} />
            </section>
          </>
        )}
      </div>
    </div>
  );
}
