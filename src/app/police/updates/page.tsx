import type { Metadata } from "next";
import { formatDate } from "@/lib/data/format";
import { UPDATES as updates } from "@/lib/updates";
import { Badge, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Mises à jour" };

export default function UpdatesPage() {
  return (
    <>
      <PageHeader title="Mises à jour" description="Ce qui a changé dans le MDT, du plus récent au plus ancien." />
      <div className="max-w-[820px] space-y-5">
        {updates.map((u, i) => (
          <article key={u.version} className="rounded-[var(--radius-lg)] border border-line bg-panel">
            <header className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
              <h2 className="text-[16px] font-semibold">{u.title}</h2>
              <span className="ident text-[12.5px] text-accent-ink">v{u.version}</span>
              <span className="text-[13px] text-text-3">{formatDate(u.date)}</span>
              {i === 0 && <Badge tone="accent" className="ml-auto">Dernière version</Badge>}
            </header>
            <ul className="divide-y divide-line">
              {u.items.map((it) => (
                <li key={it.text} className="flex gap-4 px-5 py-3.5">
                  <span className="label-mono w-28 shrink-0 pt-0.5">{it.area}</span>
                  <span className="text-[13.5px]">{it.text}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </>
  );
}
