import type { Metadata } from "next";
import { rules } from "@/lib/data/demo";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Règlement intérieur" };

export default function RulesPage() {
  return (
    <>
      <PageHeader title="Règlement intérieur" description="Les règles de service du LSPD et du BCSO." />
      <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Sommaire" className="lg:sticky lg:top-[calc(var(--topbar-h)+24px)] lg:self-start">
          <ol className="space-y-1 text-[13.5px]">
            {rules.map((r, i) => (
              <li key={r.title}>
                <a href={`#art-${i + 1}`} className="block rounded-md px-3 py-1.5 text-text-2 transition-colors hover:bg-hover hover:text-text">
                  {i + 1}. {r.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="max-w-[72ch] space-y-8">
          {rules.map((r, i) => (
            <section key={r.title} id={`art-${i + 1}`} className="scroll-mt-24">
              <h2 className="text-[17px] font-semibold">Article {i + 1} · {r.title}</h2>
              <ul className="mt-3 space-y-2">
                {r.items.map((it, j) => (
                  <li key={j} className="flex gap-3 text-[14px] leading-relaxed text-text-2">
                    <span className="tabular shrink-0 text-text-3">{i + 1}.{j + 1}</span>
                    {it}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
