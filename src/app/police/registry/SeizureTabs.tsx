import Link from "next/link";
import { cn } from "@/lib/cn";

/** Onglets « Saisies » / « Photos » de la page Saisies & preuves. */
export function SeizureTabs({ current }: { current: "seizures" | "evidence" }) {
  const tabs = [
    { id: "seizures", label: "Saisies", href: "/police/registry/seizures" },
    { id: "evidence", label: "Photos", href: "/police/registry/evidence" },
  ] as const;
  return (
    <nav aria-label="Saisies et preuves" className="mb-4 flex gap-1 border-b border-line">
      {tabs.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          aria-current={current === t.id ? "page" : undefined}
          className={cn("-mb-px border-b-2 px-3 py-2 text-[13.5px] transition-colors", current === t.id ? "border-accent font-medium text-text" : "border-transparent text-text-2 hover:text-text")}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
