import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Gate } from "@/components/Gate";
import { PageHeader } from "@/components/ui";
import { GRADES, listAccounts, RANK_ORDER } from "@/lib/accounts";
import { NAV, type NavAccess } from "@/lib/nav";
import { blockedPages, LOCKED_PAGES } from "@/lib/service";
import { cn } from "@/lib/cn";
import { PermEditor, type PermGroup } from "./PermEditor";

export const metadata: Metadata = { title: "Permissions" };

const WHO: Record<NavAccess, string> = {
  all: "tous les agents",
  officer: "Officer I et plus",
  academy: "Police Academy",
  "pa-lead": "commandement de la Police Academy",
  traffic: "Traffic Division",
  metro: "Metropolitan Division",
  review: "Division DOJ",
  doj: "Division DOJ et membres du DOJ",
  high: "commandement",
  prosecutor: "rôle Procureur",
  judge: "rôle Juge",
  lawyer: "rôle Avocat",
};

async function Permissions({ searchParams }: Pick<PageProps<"/police/gestion/permissions">, "searchParams">) {
  const [{ grade: asked }, accounts, blocked] = await Promise.all([searchParams, listAccounts(), blockedPages()]);
  const grade = typeof asked === "string" && GRADES.includes(asked) ? asked : "Rookie";
  const count = (g: string) => accounts.filter((a) => a.grade === g).length;
  const groups: PermGroup[] = NAV.map((g) => ({
    label: g.label,
    items: g.items.map((i) => ({ href: i.href, label: i.label, who: WHO[i.access ?? g.access], locked: LOCKED_PAGES.includes(i.href) })),
  }));
  const services = [
    { label: "LSPD", grades: RANK_ORDER.slice(0, 9) },
    { label: "BCSO", grades: RANK_ORDER.slice(9) },
  ];

  return (
    <>
      <PageHeader
        title="Permissions"
        description="Fermez des pages à un grade. Une page ouverte suit la règle habituelle (division, rôle, commandement) ; une page fermée disparaît du menu et son adresse est refusée."
      />
      <div className="grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
        <nav aria-label="Grades" className="space-y-4 lg:sticky lg:top-3 lg:self-start">
          {services.map((s) => (
            <div key={s.label}>
              <p className="mb-1.5 px-3 text-[11.5px] font-semibold tracking-wide text-text-3 uppercase">{s.label}</p>
              <ul className="space-y-0.5">
                {s.grades.map((g) => {
                  const shut = blocked[g]?.length ?? 0;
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
                        {shut > 0 && <span className="tabular rounded bg-danger-soft px-1.5 text-[11px]" title={`${shut} page(s) fermée(s)`}>{shut}</span>}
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
            {count(grade)} agent{count(grade) > 1 ? "s" : ""} à ce grade. Le tableau de bord, le profil et cette page restent toujours ouverts.
          </p>
          <PermEditor key={grade} grade={grade} groups={groups} closed={blocked[grade] ?? []} />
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
