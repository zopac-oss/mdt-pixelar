import Link from "next/link";
import { fullName, type Agent } from "@/lib/data";
import { DIVISIONS } from "@/lib/unit";
import { Avatar } from "@/components/ui";
import { cn } from "@/lib/cn";
import { photoSrc } from "@/lib/photo";

/** Échelons de l'organigramme, du plus haut au plus bas. Un échelon peut réunir plusieurs grades. */
const TIERS: Record<"LSPD" | "BCSO", { label: string; grades: string[]; keep?: boolean }[]> = {
  LSPD: [
    { label: "Captain", grades: ["Captain"], keep: true },
    { label: "Lieutenants", grades: ["Lieutenant"] },
    { label: "Sergeants", grades: ["Sergeant II", "Sergeant I"] },
    { label: "Officers", grades: ["SLO - Officier III + I", "Officer III", "Officer II", "Officer I"] },
    { label: "Rookies", grades: ["Rookie"] },
  ],
  BCSO: [
    { label: "Sheriff", grades: ["Sheriff"], keep: true },
    { label: "Sheriffs adjoints", grades: ["Sheriff adjoint"] },
    { label: "Deputies", grades: ["Deputy"] },
  ],
};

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

function Tree({ service, agents }: { service: "LSPD" | "BCSO"; agents: Agent[] }) {
  const rank = (a: Agent, grades: string[]) => grades.indexOf(a.grade);
  const tiers = TIERS[service]
    .map((t) => ({ ...t, people: agents.filter((a) => t.grades.includes(a.grade)).sort((x, y) => rank(x, t.grades) - rank(y, t.grades) || x.matricule.localeCompare(y.matricule, "fr", { numeric: true })) }))
    .filter((t) => t.people.length || t.keep);
  return (
    <div>
      {tiers.map((t, i) => (
        <div key={t.label}>
          {i > 0 && <Link_ />}
          <Tier label={t.label} people={t.people} big={i === 0} keep={t.keep} />
        </div>
      ))}
    </div>
  );
}

function Divisions({ agents }: { agents: Agent[] }) {
  return (
    <section aria-label="Divisions">
      <Link_ />
      <h3 className="mb-3 text-center text-[12px] font-semibold tracking-[0.08em] text-text-3 uppercase">Divisions</h3>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {DIVISIONS.map((d) => {
          const members = agents.filter((a) => a.profile?.divisions.includes(d));
          const cos = members.filter((a) => a.profile?.commands.includes(d));
          return (
            <li key={d} className="card flex flex-col p-4">
              <p className="text-[13.5px] font-semibold">{d}</p>
              <p className="tabular text-[12px] text-text-3">
                {members.length} membre{members.length > 1 ? "s" : ""}
              </p>
              <div className="mt-3 border-t border-line pt-3">
                <p className="text-[11px] font-medium tracking-[0.06em] text-text-3 uppercase">Commanding Officer</p>
                {cos.length ? (
                  <ul className="mt-1.5 space-y-1.5">
                    {cos.map((a) => (
                      <li key={a.id}>
                        <Link href={`/police/organization/agents/${a.id}`} className="flex items-center gap-2 rounded-md py-0.5 text-[13px] hover:text-accent-ink">
                          <Avatar name={fullName(a)} photo={photoSrc("agent", a.id, a.profile?.photo)} size={22} />
                          <span className="truncate">{a.matricule} | {fullName(a)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-[13px] text-text-3">Vacant</p>
                )}
              </div>
              {members.length > cos.length && (
                <div className="mt-3 flex -space-x-1.5" aria-label={`${members.length - cos.length} autres membres`}>
                  {members
                    .filter((a) => !cos.includes(a))
                    .slice(0, 8)
                    .map((a) => (
                      <span key={a.id} title={`${a.matricule} | ${fullName(a)}`} className="rounded-full ring-2 ring-panel">
                        <Avatar name={fullName(a)} photo={photoSrc("agent", a.id, a.profile?.photo)} size={24} />
                      </span>
                    ))}
                  {members.length - cos.length > 8 && <span className="tabular grid size-6 place-items-center rounded-full bg-raised text-[10px] text-text-2 ring-2 ring-panel">+{members.length - cos.length - 8}</span>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function OrgChart({ agents }: { agents: Agent[] }) {
  const lspd = agents.filter((a) => a.service !== "BCSO");
  const bcso = agents.filter((a) => a.service === "BCSO");
  return (
    <div className="space-y-10">
      <div>
        <h2 className="mb-3 text-[15px] font-semibold">Los Santos Police Department</h2>
        <Tree service="LSPD" agents={lspd} />
        <Divisions agents={agents} />
      </div>
      {bcso.length > 0 && (
        <div>
          <h2 className="mb-3 text-[15px] font-semibold">Blaine County Sheriff&apos;s Office</h2>
          <Tree service="BCSO" agents={bcso} />
        </div>
      )}
    </div>
  );
}
