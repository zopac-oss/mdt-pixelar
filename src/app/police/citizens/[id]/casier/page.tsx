import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ageAt, formatDate, fullName, getCharge, getCitizen, isOnRecord, listReports, listWarrants, nowIso, sentence } from "@/lib/data";
import { getMe } from "@/lib/me";
import { Cell, Section, Sheet, SheetFooter, SheetHeader, Signature } from "@/components/print/Sheet";
import { PrintViewer } from "@/components/print/PrintViewer";

export const metadata: Metadata = { title: "Imprimer le casier judiciaire" };

const money = (n: number) => `${n.toLocaleString("fr-FR")} $`;

export default async function PrintRecordPage({ params }: PageProps<"/police/citizens/[id]/casier">) {
  const { id } = await params;
  const [c, reports, warrants, now, me] = await Promise.all([getCitizen(id), listReports(), listWarrants(), nowIso(), getMe()]);
  if (!c) notFound();
  const record = reports.filter((r) => r.citizenIds.includes(c.id) && isOnRecord(r)).reverse();
  const active = warrants.filter((w) => w.citizenId === c.id && w.status === "Actif");
  const service = me?.service ?? "LSPD";
  const totals = record.reduce((t, r) => {
    const s = sentence(r);
    return { fine: t.fine + s.fine, minutes: t.minutes + s.minutes };
  }, { fine: 0, minutes: 0 });

  return (
    <>
      <Link href={`/police/citizens/${c.id}`} className="no-print mb-3 inline-flex text-[13px] text-text-3 hover:text-text-2">
        ← {fullName(c)}
      </Link>
      <PrintViewer title="Imprimer le casier judiciaire" pages={["le casier"]} description="Extrait du casier : identité, mandats actifs et condamnations (rapports jugés).">
        <Sheet label="le casier">
          <SheetHeader
            service={service}
            kind="Extrait de casier judiciaire"
            meta={[
              ["Édité le", formatDate(now)],
              ["Par", me ? `${me.matricule} | ${me.firstName} ${me.lastName}` : "—"],
            ]}
          />
          <Section letter="A" title="Identité">
            <div className="flex">
              <div className="grid w-[86px] shrink-0 place-items-center border border-[#999] bg-[#f4f4f4]">
                {c.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.photo} alt="" className="h-[104px] w-[86px] object-cover" />
                ) : (
                  <span className="text-[9px] text-[#888]">Photo</span>
                )}
              </div>
              <div className="grid flex-1 grid-cols-3">
                <Cell label="Nom">{c.lastName}</Cell>
                <Cell label="Prénom">{c.firstName}</Cell>
                <Cell label="Sexe">{c.sex}</Cell>
                <Cell label="Naissance">{c.birthDate ? `${formatDate(c.birthDate)}, ${ageAt(c.birthDate, now)} ans` : undefined}</Cell>
                <Cell label="Téléphone">{c.phone}</Cell>
                <Cell label="Emploi">{c.job}</Cell>
                <Cell label="Adresse" className="col-span-2">{c.address}</Cell>
                <Cell label="Appartenance">{c.affiliation}</Cell>
              </div>
            </div>
          </Section>

          <Section letter="B" title="Mandats actifs">
            {active.length ? (
              <ul className="space-y-1">
                {active.map((w) => (
                  <li key={w.id} className="border border-[#999] px-2 py-1">
                    <b>Recherché</b> · {w.reason} · émis par {w.issuedBy} le {formatDate(w.issuedAt)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[#666]">Aucun mandat actif.</p>
            )}
          </Section>

          <Section letter="C" title="Condamnations">
            {record.length ? (
              <table className="w-full border-collapse text-[10.5px]">
                <thead>
                  <tr className="border-b-2 border-[#111] text-left text-[9.5px] text-[#555]">
                    <th className="py-1 pr-2 font-medium">Date</th>
                    <th className="py-1 pr-2 font-medium">Rapport</th>
                    <th className="py-1 pr-2 font-medium">Chefs d&apos;inculpation</th>
                    <th className="py-1 pr-2 text-right font-medium">Amende</th>
                    <th className="py-1 text-right font-medium">Peine</th>
                  </tr>
                </thead>
                <tbody>
                  {record.map((r) => {
                    const s = sentence(r);
                    return (
                      <tr key={r.id} className="border-b border-[#ccc] align-top">
                        <td className="py-1 pr-2">{formatDate(r.createdAt)}</td>
                        <td className="py-1 pr-2 font-mono">{r.number}</td>
                        <td className="py-1 pr-2">
                          {r.charges.map((ch) => {
                            const g = getCharge(ch.code);
                            return g ? `${ch.count > 1 ? `${ch.count} × ` : ""}${g.label}` : ch.code;
                          }).join(" ; ")}
                        </td>
                        <td className="py-1 pr-2 text-right">{money(s.fine)}</td>
                        <td className="py-1 text-right">{s.minutes} min</td>
                      </tr>
                    );
                  })}
                  <tr className="border-t-2 border-[#111] font-bold">
                    <td colSpan={3} className="py-1.5">Total · {record.length} condamnation{record.length > 1 ? "s" : ""}</td>
                    <td className="py-1.5 pr-2 text-right">{money(totals.fine)}</td>
                    <td className="py-1.5 text-right">{totals.minutes} min</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <p className="text-[#666]">Casier vierge.</p>
            )}
          </Section>

          <div className="mt-6 flex gap-3">
            <Signature label="Agent qui délivre l'extrait" name={me ? `${me.firstName} ${me.lastName}` : undefined} date={formatDate(now)} />
            <Signature label="Cachet du service" />
          </div>
          <SheetFooter form={`${service}-CJ`} page={1} total={1} />
        </Sheet>
      </PrintViewer>
    </>
  );
}
