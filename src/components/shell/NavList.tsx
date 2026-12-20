"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { ChevronDown } from "lucide-react";
import { HOME, NAV, isActive, type NavAccess, type NavBadge } from "@/lib/nav";
import { cn } from "@/lib/cn";

export type NavRights = { access: NavAccess[]; badges: Partial<Record<NavBadge, number>>; hidden?: string[]; shown?: string[] };

/* Un seul groupe ouvert à la fois, gardé dans le navigateur.
   Ouvrir un groupe referme l'autre ; arriver sur une page ouvre son groupe. */
const KEY = "mdt:nav-open";
const EVENT = "mdt:nav-open";
const DEFAULT = "procedures";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
const readOpen = () => localStorage.getItem(KEY) ?? DEFAULT;

function setOpen(key: string) {
  localStorage.setItem(KEY, key);
  window.dispatchEvent(new Event(EVENT));
}

export function ActiveNav(props: NavRights) {
  return <NavList pathname={usePathname()} {...props} />;
}

export function NavList({ pathname, access, badges, hidden = [], shown = [] }: NavRights & { pathname: string }) {
  const stored = useSyncExternalStore(subscribe, readOpen, () => DEFAULT);
  const allowed = (a: NavAccess) => a === "all" || access.includes(a);
  // Une seule page active : celle dont l’adresse colle le mieux
  const current = [HOME, ...NAV.flatMap((g) => g.items)]
    .filter((i) => isActive(pathname, i.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const hereGroup = NAV.find((g) => g.items.some((i) => i.href === current))?.key;
  // En changeant de page, le groupe de la nouvelle page s'ouvre (et referme les autres)
  useEffect(() => {
    if (hereGroup) setOpen(hereGroup);
  }, [hereGroup]);

  const home = current === HOME.href;

  return (
    <div className="space-y-0.5">
      {/* Page d'accueil : hors des catégories */}
      <Link
        href={HOME.href}
        aria-current={home ? "page" : undefined}
        className={cn(
          "mb-2 flex h-9 items-center gap-2.5 rounded-lg px-3 text-[13.5px] transition-colors duration-150",
          home ? "bg-raised font-medium text-text shadow-[inset_0_0_0_1px_var(--line-strong)]" : "text-text-2 hover:bg-hover hover:text-text",
        )}
      >
        <HOME.icon aria-hidden className={cn("size-4 shrink-0", home ? "text-text" : "text-text-3")} />
        <span className="truncate">{HOME.label}</span>
      </Link>
      {NAV.map((group) => {
        // Une page peut avoir sa propre règle : le groupe s'affiche dès qu'une de ses pages est permise
        const items = group.items.filter((i) => (allowed(i.access ?? group.access) || shown.includes(i.href)) && !hidden.includes(i.href));
        if (!items.length) return null;
        const expanded = stored === group.key;
        const waiting = items.reduce((n, i) => n + (i.badge ? (badges[i.badge] ?? 0) : 0), 0);
        const id = `nav-${group.key}`;
        return (
          <div key={group.key}>
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={id}
              onClick={() => setOpen(expanded ? "" : group.key)}
              className="group flex h-8 w-full items-center gap-1.5 rounded-md px-2 text-left"
            >
              <ChevronDown
                aria-hidden
                className={cn("size-3.5 text-text-3 transition-transform duration-150 ease-[var(--ease-out)]", !expanded && "-rotate-90")}
              />
              <span className="flex-1 text-[12.5px] font-medium text-text-3 group-hover:text-text-2">{group.label}</span>
              {!expanded && waiting > 0 && <Count n={waiting} />}
            </button>
            <div id={id} className="fold" data-open={expanded}>
              <ul className="space-y-px pt-0.5 pb-2" inert={!expanded}>
                {items.map((item) => {
                  const active = item.href === current;
                  const n = item.badge ? (badges[item.badge] ?? 0) : 0;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex h-9 items-center gap-2.5 rounded-lg px-3 text-[13.5px] transition-colors duration-150",
                          active ? "bg-raised font-medium text-text shadow-[inset_0_0_0_1px_var(--line-strong)]" : "text-text-2 hover:bg-hover hover:text-text",
                        )}
                      >
                        <item.icon aria-hidden className={cn("size-4 shrink-0", active ? "text-text" : "text-text-3")} style={item.color ? { color: item.color } : undefined} />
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
        "ident grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-white",
        className,
      )}
    >
      {n > 99 ? "99+" : n}
      <span className="sr-only"> en attente</span>
    </span>
  );
}
