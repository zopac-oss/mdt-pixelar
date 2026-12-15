"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FileText, Folder, Siren, User, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type Tab = { href: string; title: string; kind: "citizen" | "report" | "incident" | "file" };

/** Fiches que l'on garde ouvertes en onglets, comme sur une tablette. */
const KINDS: [RegExp, Tab["kind"]][] = [
  [/^\/police\/citizens\/(?!nouveau)[^/]+$/, "citizen"],
  [/^\/police\/registry\/arrest-reports\/(?!nouveau)[^/]+$/, "report"],
  [/^\/police\/incidents\/[^/]+$/, "incident"],
  [/^\/police\/enquete\/dossiers\/[^/]+$/, "file"],
];
const ICONS: Record<Tab["kind"], LucideIcon> = { citizen: User, report: FileText, incident: Siren, file: Folder };
const KEY = "mdt-tabs";
const SUFFIX = / · MDT.*$/;

function load(): Tab[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function OpenTabs() {
  const path = usePathname();
  const router = useRouter();
  const [tabs, setTabs] = useState<Tab[]>([]);

  useEffect(() => {
    const kind = KINDS.find(([re]) => re.test(path))?.[1];
    const sync = () => {
      let list = load();
      if (kind) {
        const title = document.title.replace(SUFFIX, "").trim() || "Fiche";
        const i = list.findIndex((t) => t.href === path);
        if (i >= 0) list[i] = { ...list[i], title };
        else list = [...list, { href: path, title, kind }].slice(-8);
        localStorage.setItem(KEY, JSON.stringify(list));
      }
      setTabs(list);
    };
    // Le titre de la page arrive un peu après la navigation.
    const t = setTimeout(sync, 350);
    return () => clearTimeout(t);
  }, [path]);

  function close(href: string) {
    const list = tabs.filter((t) => t.href !== href);
    localStorage.setItem(KEY, JSON.stringify(list));
    setTabs(list);
    if (href === path) router.push(list.at(-1)?.href ?? "/police/dashboard");
  }

  if (!tabs.length) return null;
  return (
    <nav aria-label="Fiches ouvertes" className="no-print mb-4 flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]">
      {tabs.map((t) => {
        const Icon = ICONS[t.kind];
        const active = t.href === path;
        return (
          <span key={t.href} className={cn("group -mb-px flex shrink-0 items-center border-b-2", active ? "border-text" : "border-transparent")}>
            <Link
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={cn("flex h-9 max-w-[200px] items-center gap-2 pr-1 pl-3 text-[13px]", active ? "text-text" : "text-text-3 hover:text-text-2")}
            >
              <Icon aria-hidden className="size-3.5 shrink-0" />
              <span className="truncate">{t.title}</span>
            </Link>
            <button
              type="button"
              onClick={() => close(t.href)}
              aria-label={`Fermer ${t.title}`}
              className={cn("mr-1 grid size-6 place-items-center rounded text-text-3 hover:bg-hover hover:text-text", !active && "opacity-0 group-hover:opacity-100 focus-visible:opacity-100")}
            >
              <X aria-hidden className="size-3" />
            </button>
          </span>
        );
      })}
    </nav>
  );
}
