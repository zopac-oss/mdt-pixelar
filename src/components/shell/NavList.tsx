"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";
import { cn } from "@/lib/cn";

export function ActiveNav() {
  return <NavList pathname={usePathname()} />;
}

export function NavList({ pathname }: { pathname: string }) {
  return (
    <>
      {NAV.map((group) => (
        <div key={group.label} className="mt-4 first:mt-1">
          <p className="px-3 pb-1.5 text-[12px] font-medium text-text-3">{group.label}</p>
          <ul className="space-y-px">
            {group.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex h-9 items-center gap-3 rounded-md px-3 text-[13.5px] transition-colors duration-150",
                      active ? "bg-accent-soft font-medium text-text" : "text-text-2 hover:bg-hover hover:text-text",
                    )}
                  >
                    <Icon
                      aria-hidden
                      className={cn("size-[17px] shrink-0", active ? "text-accent-ink" : "text-text-3 group-hover:text-text-2")}
                      strokeWidth={1.8}
                    />
                    <span className="truncate">{item.label}</span>
                    {!item.ready && (
                      <span className="ml-auto size-1.5 shrink-0 rounded-full bg-line-strong" title="En construction" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </>
  );
}
