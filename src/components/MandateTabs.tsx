import Link from "next/link";
import { cn } from "@/lib/cn";

/** Deux vues d'une même page « Mandats » : les demandes (parquet, juge) et les mandats en vigueur. */
export function MandateTabs({ current }: { current: "demandes" | "registre" }) {
  const tabs = [
    { id: "demandes", label: "Demandes de mandat", href: "/police/justice/mandats" },
    { id: "registre", label: "Mandats en vigueur", href: "/police/registry/warrants" },
  ] as const;
  return (
    <nav aria-label="Vues des mandats" className="mb-5 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          aria-current={t.id === current ? "page" : undefined}
          className={cn(
            "-mb-px flex h-10 shrink-0 items-center border-b-2 px-3.5 text-[13.5px] transition-colors duration-150",
            t.id === current ? "border-accent font-medium text-text" : "border-transparent text-text-2 hover:text-text",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
