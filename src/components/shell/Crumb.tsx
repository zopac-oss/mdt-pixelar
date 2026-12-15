"use client";

import { usePathname } from "next/navigation";
import { EXTRA, NAV, isActive } from "@/lib/nav";

/** Où l'on est : groupe › page, en haut à gauche. */
export function Crumb() {
  const pathname = usePathname();
  let best: { group: string; label: string; len: number } | null = null;
  for (const g of NAV)
    for (const i of g.items)
      if (isActive(pathname, i.href) && (!best || i.href.length > best.len)) best = { group: g.label, label: i.label, len: i.href.length };
  for (const i of EXTRA)
    if (isActive(pathname, i.href)) best = { group: "MDT", label: i.label, len: i.href.length };
  if (!best) return <span aria-hidden />;
  return (
    <p className="label-mono hidden min-w-0 truncate lg:block">
      <span aria-hidden className="mr-2 inline-block size-[6px] bg-accent align-middle" />
      {best.group}
    </p>
  );
}
