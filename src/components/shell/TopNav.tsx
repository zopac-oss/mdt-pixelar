"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, House, Siren, Users } from "lucide-react";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/police/dashboard", label: "Accueil", icon: House },
  { href: "/police/citizens", label: "Citoyens", icon: Users },
  { href: "/police/registry/arrest-reports", label: "Rapports", icon: FileText },
  { href: "/police/incidents", label: "Incidents", icon: Siren },
];

/** Raccourcis du haut : les pages ouvertes le plus souvent pendant le service. */
export function TopNav() {
  const path = usePathname();
  return (
    <nav aria-label="Raccourcis" className="flex items-center gap-0.5">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = path === href || path.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-9 items-center gap-2 rounded-full px-3.5 text-[13.5px] transition-colors duration-150",
              active ? "bg-raised font-medium text-text shadow-[inset_0_0_0_1px_var(--line-strong)]" : "text-text-2 hover:text-text",
            )}
          >
            <Icon aria-hidden className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
