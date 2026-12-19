import Link from "next/link";
import { cn } from "@/lib/cn";
import type { Metadata } from "next";
import { Suspense } from "react";
import { searchAll, type SearchHit } from "@/lib/data";
import { Empty, PageHeader, Panel } from "@/components/ui";
import Loading from "../loading";

export const metadata: Metadata = { title: "Recherche" };

const ORDER: SearchHit["kind"][] = ["Citoyen", "Véhicule", "Arme", "Rapport"];

export default function SearchPage({ searchParams }: PageProps<"/police/search">) {
  return (
    <Suspense fallback={<Loading />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/police/search">, "searchParams">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const hits = await searchAll(q, 200);
  const groups = ORDER.map((k) => ({ kind: k, items: hits.filter((h) => h.kind === k) })).filter((g) => g.items.length);

  return (
    <>
      <PageHeader
        title={q ? `Résultats pour « ${q} »` : "Recherche"}
        description={q ? `${hits.length} résultat${hits.length > 1 ? "s" : ""}` : "Tapez au moins 2 lettres dans la barre de recherche."}
      />
      {groups.length ? (
        <div className="space-y-5">
          {groups.map((g) => (
            <Panel key={g.kind} title={`${g.kind}s`} action={<span className="tabular text-[12.5px] text-text-3">{g.items.length}</span>}>
              <ul className="divide-y divide-line">
                {g.items.map((h) => (
                  <li key={h.kind + h.id}>
                    <Link href={h.href} className="row-link flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <span className="flex min-w-0 items-center gap-3">
                        {g.kind === "Citoyen" &&
                          (h.photo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={h.photo} alt="" className="size-9 shrink-0 rounded-full object-cover" />
                          ) : (
                            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-[12px] font-semibold text-text-2">
                              {h.title.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                            </span>
                          ))}
                        <span className={cn("min-w-0 [overflow-wrap:anywhere] sm:truncate", g.kind === "Citoyen" || g.kind === "Rapport" ? "font-medium" : "font-mono")}>{h.title}</span>
                      </span>
                      <span className="min-w-0 text-[13px] text-text-3 sm:truncate">{h.detail}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      ) : (
        q && <Panel><Empty>Aucun résultat pour « {q} ».</Empty></Panel>
      )}
    </>
  );
}
