"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { ChevronRight } from "lucide-react";
import { NAV, isActive, type NavAccess, type NavBadge } from "@/lib/nav";
import { cn } from "@/lib/cn";

export type NavRights = { access: NavAccess[]; badges: Partial<Record<NavBadge, number>> };

/* Groupes ouverts, gardés dans le navigateur d'une session à l'autre */
const KEY = "mdt:nav-open";
const EVENT = "mdt:nav-open";
const DEFAULT = "terrain";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
const readOpen = () => localStorage.getItem(KEY) ?? DEFAULT;

function toggle(key: string, current: string[]) {
  const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
  localStorage.setItem(KEY, next.join(","));
  window.dispatchEvent(new Event(EVENT));
}

export function ActiveNav(props: NavRights) {
  return <NavList pathname={usePathname()} {...props} />;
}

export function NavList({ pathname, access, badges }: NavRights & { pathname: string }) {
  const stored = useSyncExternalStore(subscribe, readOpen, () => DEFAULT);
  const open = stored ? stored.split(",") : [];
  const allowed = (a: NavAccess) => a === "all" || access.includes(a);
  // Une seule page active : celle dont l’adresse colle le mieux
  const current = NAV.flatMap((g) => g.items)
    .filter((i) => isActive(pathname, i.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="space-y-1">
      {NAV.filter((g) => allowed(g.access)).map((group) => {
        const items = group.items.filter((i) => !i.access || allowed(i.access));
        const here = items.some((i) => i.href === current);
        const expanded = here || open.includes(group.key);
        const waiting = items.reduce((n, i) => n + (i.badge ? (badges[i.badge] ?? 0) : 0), 0);
        const id = `nav-${group.key}`;
        return (
          <div key={group.key}>
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={id}
              disabled={here}
              onClick={() => toggle(group.key, open)}
              className="group flex h-8 w-full items-center gap-2 rounded-md px-3 text-left transition-colors duration-150 enabled:hover:bg-hover"
            >
              <span className={cn("label-mono flex-1", here && "text-accent-ink")}>{group.label}</span>
              {!expanded && waiting > 0 && <Count n={waiting} />}
              {!here && (
                <ChevronRight
                  aria-hidden
                  className={cn(
                    "size-3.5 text-text-3 transition-transform duration-150 ease-[var(--ease-out)]",
                    expanded && "rotate-90",
                  )}
                />
              )}
            </button>
            <div id={id} className="fold" data-open={expanded}>
              <ul className="space-y-px pb-2" inert={!expanded}>
                {items.map((item) => {
                  const active = item.href === current;
                  const Icon = item.icon;
                  const n = item.badge ? (badges[item.badge] ?? 0) : 0;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group relative flex h-9 items-center gap-3 rounded-md pr-2 pl-3 text-[13.5px] transition-colors duration-150",
                          active ? "bg-accent-soft font-medium text-text" : "text-text-2 hover:bg-hover hover:text-text",
                        )}
                      >
                        {active && <span aria-hidden className="absolute inset-y-2 left-0 w-[3px] rounded-r-sm bg-accent" />}
                        <Icon
                          aria-hidden
                          className={cn("size-[17px] shrink-0", active ? "text-accent" : "text-text-3 group-hover:text-text-2")}
                          strokeWidth={1.8}
                        />
                        <span className="truncate">{item.label}</span>
                        {n > 0 && <Count n={n} className="ml-auto" />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Count({ n, className }: { n: number; className?: string }) {
  return (
    <span
      className={cn(
        "ident grid h-5 min-w-5 place-items-center rounded-sm bg-accent px-1 text-[11px] font-semibold text-on-accent",
        className,
      )}
    >
      {n > 99 ? "99+" : n}
      <span className="sr-only"> en attente</span>
    </span>
  );
}
