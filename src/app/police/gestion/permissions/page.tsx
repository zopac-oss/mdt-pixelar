import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Gate } from "@/components/Gate";
import { PageHeader } from "@/components/ui";
import { GRADES, listAccounts, RANK_ORDER } from "@/lib/accounts";
import { NAV, type NavAccess } from "@/lib/nav";
import { DIVISION_WRITE, gradeDefault, LEVELS, LOCKED_PAGES, OPEN_GROUPS, permRules, type Level } from "@/lib/service";
import { cn } from "@/lib/cn";
import { PermEditor, type PermGroup } from "./PermEditor";

/** Ce que donne la règle habituelle à un grade (null : dépend d'une division ou d'un rôle). */
function defaults(access: NavAccess, grade: string): Record<Level, boolean | null> {
  const r = RANK_ORDER.length - 1 - RANK_ORDER.indexOf(grade);
  const base = access === "all" ? true : access === "officer" ? r >= 1 : access === "high" ? r >= 7 : null;
  const step = (ok: boolean) => (base === null ? null : base && ok);
  return { view: base, use: base, create: base, edit: step(gradeDefault(grade, "edit")), admin: step(gradeDefault(grade, "admin")) };
}

export const metadata: Metadata = { title: "Permissions" };

const WHO: Record<NavAccess, string> = {
  all: "tous les agents",
  officer: "Officer I et plus",
  academy: "Police Academy",
  "pa-lead": "commandement de la Police Academy",
  traffic: "Traffic Division",
  metro: "Metropolitan Division",
  "metro-command": "commandement de la Metropolitan Division",
  review: "DOJ Division",
  doj: "DOJ Division et ses membres",
  spv: "Supervisor team (SPV) et commandement",
  high: "commandement",
  prosecutor: "rôle Procureur",
  judge: "rôle Juge",
  lawyer: "rôle Avocat",
  "pole-b": "rôle B Platoon",
  "pole-c": "rôle C Platoon",
  "pole-d": "rôle D Platoon",
  "pole-k9": "rôle K9 Platoon",
  "pole-h": "rôle H Platoon",
};

async function Permissions({ searchParams }: Pick<PageProps<"/police/gestion/permissions">, "searchParams">) {
  const [{ grade: asked }, accounts, rules] = await Promise.all([searchParams, listAccounts(), permRules()]);
  const grade = typeof asked === "string" && GRADES.includes(asked) ? asked : "Rookie";
  const count = (g: string) => accounts.filter((a) => a.grade === g).length;
  const groups: PermGroup[] = NAV.map((g) => {
    const open = OPEN_GROUPS.includes(g.key);
    return {
      label: g.label,
      open,
      items: g.items.map((i) => ({
        href: i.href,
        label: i.label,
        who: i.href in DIVISION_WRITE ? `lecture pour tous ; écriture : ${DIVISION_WRITE[i.href] ?? "personne"}` : WHO[i.access ?? g.access],
        locked: open || LOCKED_PAGES.includes(i.href),
        fixed: i.href in DIVISION_WRITE,
        defaults: i.href in DIVISION_WRITE ? { ...defaults(i.access ?? g.access, grade), create: DIVISION_WRITE[i.href] ? null : false, edit: DIVISION_WRITE[i.href] ? null : false, admin: DIVISION_WRITE[i.href] ? null : false } : defaults(i.access ?? g.access, grade),
      })),
    };
  });
  const set = (g: string) => Object.values(rules[g] ?? {}).reduce((n, r) => n + Object.keys(r).length, 0);
  const services = [
    { label: "LSPD", grades: RANK_ORDER },
  ];

  return (
    <>
      <PageHeader
        title="Permissions"
        description="Pour chaque grade et chaque page, cinq niveaux : voir, utiliser, créer, modifier, administrer. Sans réglage, la règle habituelle s'applique (grade, division, rôle). Procédures, Registres et Ressources restent visibles par tous."
      />
      <div className="grid gap-5 lg:grid-cols-[190px_minmax(0,1fr)]">
        <nav aria-label="Grades" className="space-y-4 lg:sticky lg:top-3 lg:self-start">
          {services.map((s) => (
            <div key={s.label}>
              <p className="mb-1.5 px-3 text-[11.5px] font-semibold tracking-wide text-text-3 uppercase">{s.label}</p>
              <ul className="space-y-0.5">
                {s.grades.map((g) => {
                  const shut = set(g);
                  return (
                    <li key={g}>
                      <Link
                        href={`?grade=${encodeURIComponent(g)}`}
                        aria-current={g === grade ? "page" : undefined}
                        className={cn(
                          "flex h-9 items-center gap-2 rounded-md px-3 text-[13.5px] transition-colors duration-150",
                          g === grade ? "bg-accent-soft font-medium text-text" : "text-text-2 hover:bg-raised hover:text-text",
                        )}
                      >
                        <span className="min-w-0 flex-1 truncate">{g}</span>
                        {shut > 0 && <span className="tabular rounded bg-accent-soft px-1.5 text-[11px] text-accent-ink" title={`${shut} réglage(s)`}>{shut}</span>}
                        <span className="tabular text-[12px] text-text-3">{count(g)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="min-w-0">
          <h2 className="mb-1 text-[16px] font-semibold">{grade}</h2>
          <p className="mb-4 text-[13px] text-text-2">
            {count(grade)} agent{count(grade) > 1 ? "s" : ""} à ce grade. Par défaut : voir, utiliser et créer pour tous ; modifier dès Officer I ; administrer (valider, supprimer) dès Lieutenant.
          </p>
          <PermEditor key={grade} grade={grade} groups={groups} levels={LEVELS.map((l) => ({ ...l }))} initial={rules[grade] ?? {}} />
        </div>
      </div>
    </>
  );
}

export default function PermissionsPage(props: PageProps<"/police/gestion/permissions">) {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">
        <Permissions searchParams={props.searchParams} />
      </Gate>
    </Suspense>
  );
}
