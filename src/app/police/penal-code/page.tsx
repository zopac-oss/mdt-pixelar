import type { Metadata } from "next";
import { listCharges } from "@/lib/data";
import { COMPETENCES, WEAPON_CLASSES } from "@/lib/data/penal-code";
import { PageHeader } from "@/components/ui";
import { PenalCode } from "./PenalCode";

export const metadata: Metadata = { title: "Code pénal" };

const th = "py-2.5 pr-4 text-left text-[11.5px] font-semibold tracking-wide text-text-3 uppercase";

export default function PenalCodePage() {
  return (
    <>
      <PageHeader title="Code pénal" description="Cochez des chefs pour calculer la peine. C'est la même liste que dans le rapport d'arrestation." />
      <PenalCode charges={listCharges()} />

      <section aria-labelledby="competences" className="mt-8">
        <h2 id="competences" className="mb-3 text-[15px] font-semibold">Qui est compétent</h2>
        <div className="card relative @container/stack">
          <table className="@max-[900px]/stack:stacked w-full text-[13px]">
            <thead className="border-b border-line">
              <tr>
                <th scope="col" className={`${th} pl-5`}>Catégorie</th>
                <th scope="col" className={th}>Description</th>
                <th scope="col" className={th}>LSPD</th>
                <th scope="col" className={th}>Procureur</th>
                <th scope="col" className={`${th} pr-5`}>Juge / autorité judiciaire</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line align-top">
              {COMPETENCES.map((c) => (
                <tr key={c.level}>
                  <th scope="row" className="py-3 pr-4 pl-5 text-left font-semibold">{c.level}</th>
                  <td data-label="Description" className="py-3 pr-4 text-text-2">{c.what}</td>
                  <td data-label="LSPD" className="py-3 pr-4">{c.lspd}</td>
                  <td data-label="Procureur" className="py-3 pr-4">{c.prosecutor}</td>
                  <td data-label="Juge / autorité judiciaire" className="py-3 pr-5">{c.judge}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="armes" className="mt-8">
        <h2 id="armes" className="mb-3 text-[15px] font-semibold">Classification des armes</h2>
        <div className="card relative @container/stack">
          <table className="@max-[720px]/stack:stacked w-full text-[13px]">
            <thead className="border-b border-line">
              <tr>
                <th scope="col" className={`${th} pl-5`}>Classe</th>
                <th scope="col" className={th}>Nature</th>
                <th scope="col" className={th}>Mode d&apos;utilisation</th>
                <th scope="col" className={`${th} pr-5`}>Armes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line align-top">
              {WEAPON_CLASSES.map((w) => (
                <tr key={w.cls}>
                  <th scope="row" className="py-3 pr-4 pl-5 text-left">
                    <span className="grid size-7 place-items-center rounded-md bg-raised font-mono font-semibold">{w.cls}</span>
                  </th>
                  <td data-label="Nature" className="py-3 pr-4 font-medium">{w.nature}</td>
                  <td data-label="Utilisation" className="py-3 pr-4 text-text-2">{w.use}</td>
                  <td data-label="Armes" className="py-3 pr-5 text-text-2">{w.list}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
