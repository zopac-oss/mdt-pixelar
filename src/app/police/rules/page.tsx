import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { ARTICLES, PREAMBLE, UPDATED, type Block } from "./rules";

export const metadata: Metadata = { title: "Règlement intérieur" };

function Item({ b }: { b: Block }) {
  if ("r" in b)
    return (
      <li className="flex gap-3 py-2">
        <span className="h-fit shrink-0 rounded bg-raised px-1.5 py-0.5 font-mono text-[11.5px] text-accent-ink tabular">{b.r}</span>
        <span className="text-[13.5px] leading-relaxed">{b.t}</span>
      </li>
    );
  if ("list" in b)
    return (
      <li className="py-1">
        <ul className="list-disc space-y-1 pl-5 text-[13.5px] text-text-2">{b.list.map((x) => <li key={x}>{x}</li>)}</ul>
      </li>
    );
  if ("table" in b)
    return (
      <li className="py-2">
        <div className="@container/stack rounded-md border border-line">
          <table className="@max-[520px]/stack:stacked w-full text-[13px]">
            <thead className="bg-raised text-left text-[12px] text-text-3">
              <tr>{b.table.head.map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {b.table.rows.map((row, i) => <tr key={i}>{row.map((c, j) => <td key={j} data-label={j ? b.table.head[j] : undefined} className={j === 0 ? "px-3 py-2 font-medium" : "px-3 py-2 text-text-2"}>{c}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      </li>
    );
  return (
    <li className="py-2 text-[13.5px] leading-relaxed text-text-2">
      {b.lead && <strong className="font-semibold text-text">{b.lead} : </strong>}
      {b.p}
    </li>
  );
}

/** Règlement intérieur : sommaire à gauche, articles numérotés à droite. */
export default function RulesPage() {
  return (
    <>
      <PageHeader title="Règlement intérieur" description={`Les règles de service du LSPD, sous commandement du Command Staff. Dernière mise à jour le ${UPDATED}.`} />
      <div className="grid items-start gap-6 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Sommaire" className="card top-4 p-3 lg:sticky">
          <p className="px-2 pb-2 text-[11.5px] font-semibold tracking-[0.08em] text-text-3 uppercase">Sommaire</p>
          <ol className="space-y-0.5 text-[13px]">
            <li><a href="#preambule" className="block rounded px-2 py-1.5 hover:bg-hover">Préambule</a></li>
            {ARTICLES.map((a, i) => (
              <li key={a.id}><a href={`#${a.id}`} className="block rounded px-2 py-1.5 hover:bg-hover"><span className="tabular text-text-3">{i + 1}.</span> {a.title}</a></li>
            ))}
          </ol>
        </nav>
        <div className="min-w-0 space-y-6">
          <section id="preambule" className="card scroll-mt-4 p-5">
            <h2 className="text-[16px] font-semibold">Préambule</h2>
            {PREAMBLE.text.map((t) => <p key={t} className="mt-2 text-[13.5px] leading-relaxed text-text-2">{t}</p>)}
            <ul className="mt-3 list-disc space-y-1 pl-5 text-[13.5px] text-text-2">{PREAMBLE.goals.map((g) => <li key={g}>{g}</li>)}</ul>
          </section>
          {ARTICLES.map((a, i) => (
            <section key={a.id} id={a.id} className="card scroll-mt-4 p-5">
              <h2 className="text-[16px] font-semibold">Article {i + 1} : {a.title}</h2>
              {a.intro && <p className="mt-1.5 text-[13.5px] text-text-2">{a.intro}</p>}
              {a.parts.map((p) => (
                <div key={p.id} className="mt-5">
                  <h3 className="text-[14px] font-semibold"><span className="tabular text-accent-ink">{p.id}</span> {p.title}</h3>
                  <ul className="mt-1 divide-y divide-line">{p.blocks.map((b, j) => <Item key={j} b={b} />)}</ul>
                </div>
              ))}
            </section>
          ))}
          <p className="text-center text-[12.5px] text-text-3">Capitaine 15 | Dwayne Shepherd · Règlement intérieur du LSPD sous commandement du Command Staff.</p>
        </div>
      </div>
    </>
  );
}
