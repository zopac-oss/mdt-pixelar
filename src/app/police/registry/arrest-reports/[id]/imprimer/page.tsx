import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ageAt, directory, formatDate, formatDateTime, fullName, getCharge, getIncident, getReport, nowIso, qualification, sentence } from "@/lib/data";
import { Cell, Seal, SERVICE_NAMES, Section, Sheet, SheetFooter, SheetHeader, Signature } from "@/components/print/Sheet";
import { PrintViewer } from "@/components/print/PrintViewer";

export const metadata: Metadata = { title: "Imprimer le rapport" };

const money = (n: number) => `${n.toLocaleString("fr-FR")} $`;

export default async function PrintReportPage({ params }: PageProps<"/police/registry/arrest-reports/[id]/imprimer">) {
  const { id } = await params;
  const [r, dir, now] = await Promise.all([getReport(id), directory(), nowIso()]);
  if (!r) notFound();
  const incident = r.incidentId ? await getIncident(r.incidentId) : null;
  const author = dir.agent(r.authorId);
  const service = author?.service ?? "LSPD";
  const people = r.citizenIds.map((cid) => dir.citizen(cid)).filter((c) => !!c);
  const s = sentence(r);
  const lines = r.charges.flatMap((c) => {
    const ch = getCharge(c.code);
    return ch ? [{ ...ch, count: c.count }] : [];
  });
  const checked = [...(r.history ?? [])].reverse().find((h) => h.action.startsWith("Validé"));
  const subject = people.length ? people.map((c) => fullName(c)).join(", ") : "individu non identifié";
  const meta: [string, string][] = [
    ["N° de rapport", r.number],
    ["Rédigé le", formatDateTime(r.createdAt)],
    ["Statut", r.status],
  ];
  const total = 3;

  return (
    <>
      <Link href={`/police/registry/arrest-reports/${r.id}`} className="no-print mb-3 inline-flex text-[13px] text-text-3 hover:text-text-2">
        ← {r.number}
      </Link>
      <PrintViewer title="Imprimer le rapport" pages={["la page de garde", "la page 1", "la page 2"]} description="Le rapport mis en page comme un dossier du service : une page de garde et deux pages A4.">
        {/* Page de garde : chemise cartonnée */}
        <Sheet label="la page de garde" className="!bg-[#e9d19b] !px-0 !py-0">
          <div className="absolute top-0 right-[64px] rounded-b-[10px] bg-[#dcc185] px-6 py-2 font-mono text-[12px] font-bold text-[#3b2c0c]">{r.number}</div>
          <div className="flex flex-1 flex-col items-center justify-center text-center text-[#2c2208]">
            <Seal service={service} size={190} />
            <p className="mt-7 text-[12px]">État de San Andreas</p>
            <p className="text-[26px] font-bold">{SERVICE_NAMES[service] ?? service}</p>
            <p className="mt-2 text-[14px]">Rapport d&apos;arrestation</p>
          </div>
          <div className="mx-auto mb-[120px] w-[340px] border-2 border-[#3b2c0c] bg-[#fbf6e6] px-6 py-4 text-center text-[#2c2208]">
            <p className="font-mono text-[18px] font-bold">{r.number}</p>
            <p className="mt-1 text-[12px]">Rapport d&apos;arrestation de {subject}</p>
          </div>
          <p className="pb-6 text-center text-[9px] text-[#5a4718]">Formulaire {service}-RA</p>
        </Sheet>

        {/* Page 1 : intervention, personnes, chefs */}
        <Sheet label="la page 1">
          <SheetHeader service={service} kind="Rapport d'arrestation" meta={meta} />
          <h2 className="text-[16px] font-bold">{r.title}</h2>
          <p className="mb-4 text-[11px] text-[#555]">Rapport d&apos;arrestation de {subject}</p>

          <Section letter="A" title="Intervention">
            <div className="grid grid-cols-2">
              <Cell label="Rédacteur">{author ? `${author.grade} ${fullName(author)} (${author.matricule})` : r.authorId}</Cell>
              <Cell label="Date du rapport">{formatDateTime(r.createdAt)}</Cell>
              <Cell label="Agents présents" className="col-span-2">
                {r.agentIds.map((a) => dir.agentName(a)).join(", ")}
              </Cell>
              <Cell label="Incident actif lié">{incident ? incident.title : "Aucun"}</Cell>
              <Cell label="Lieu">{incident?.location}</Cell>
            </div>
          </Section>

          <Section letter="B" title={people.length > 1 ? "Personnes interpellées" : "Personne interpellée"}>
            <div className="space-y-2">
              {people.map((c) => (
                <div key={c.id} className="flex">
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
                  <div className="grid w-[116px] shrink-0 grid-cols-2">
                    {["Pouce D", "Index D"].map((f) => (
                      <div key={f} className="flex flex-col items-center justify-between border border-[#999] px-1 py-1">
                        <span className="text-[8px] text-[#666]">{f}</span>
                        <span aria-hidden className="h-[58px] w-[42px] rounded-[50%] border-[3px] border-double border-[#bbb]" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {!people.length && <p className="border border-[#999] px-2 py-2 text-[#666]">Aucun individu renseigné.</p>}
            </div>
          </Section>

          <Section letter="C" title="Chefs d'inculpation">
            <table className="w-full border-collapse text-[10.5px]">
              <thead>
                <tr className="border-b-2 border-[#111] text-left text-[9.5px] text-[#555]">
                  <th className="py-1 pr-2 font-medium">Code</th>
                  <th className="py-1 pr-2 font-medium">Chef d&apos;inculpation</th>
                  <th className="py-1 pr-2 font-medium">Catégorie</th>
                  <th className="py-1 pr-2 text-right font-medium">Nb</th>
                  <th className="py-1 pr-2 text-right font-medium">Amende</th>
                  <th className="py-1 text-right font-medium">Peine</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l) => (
                  <tr key={l.code} className="border-b border-[#ccc]">
                    <td className="py-1 pr-2 font-mono">{l.code}</td>
                    <td className="py-1 pr-2">{l.label}</td>
                    <td className="py-1 pr-2">{l.category}</td>
                    <td className="py-1 pr-2 text-right">{l.count}</td>
                    <td className="py-1 pr-2 text-right">{money(l.fine * l.count)}</td>
                    <td className="py-1 text-right">{l.minutes * l.count} min</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-[#111] font-bold">
                  <td colSpan={4} className="py-1.5">Total{r.judgement ? " (fixé par le DOJ)" : ""} · Qualification : {qualification(r)}</td>
                  <td className="py-1.5 pr-2 text-right">{money(s.fine)}</td>
                  <td className="py-1.5 text-right">{s.minutes} min</td>
                </tr>
              </tbody>
            </table>
          </Section>

          <Section letter="D" title="Objets saisis">
            <div className="grid grid-cols-2 gap-x-4">
              <div>
                <p className="mb-1 text-[9.5px] text-[#555]">Armes</p>
                {r.weapons?.length ? (
                  <ul className="space-y-0.5">
                    {r.weapons.map((w, i) => (
                      <li key={i}>
                        {i + 1}. {w.type} · N° {w.serial || "inconnu"} · {w.used ? "utilisée" : "non utilisée"}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[#666]">Aucune arme saisie.</p>
                )}
              </div>
              <div>
                <p className="mb-1 text-[9.5px] text-[#555]">Autres objets</p>
                {r.seized?.length ? (
                  <ul className="space-y-0.5">
                    {r.seized.map((z, i) => (
                      <li key={i}>
                        {z.item} · {z.qty}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[#666]">Aucun objet saisi.</p>
                )}
              </div>
            </div>
          </Section>
          <SheetFooter form={`${service}-RA`} page={1} total={total - 1} />
        </Sheet>

        {/* Page 2 : exposé des faits et signatures */}
        <Sheet label="la page 2">
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <Seal service={service} size={420} faded />
          </div>
          <Section letter="E" title="Exposé des faits">
            <p className="relative text-[10.5px] leading-[1.55] whitespace-pre-line">{r.facts?.trim() || "Non rédigé."}</p>
          </Section>
          <p className="relative mt-2 mb-3 text-[10px] italic text-[#444]">Je certifie que les faits rapportés ci-dessus sont exacts et complets à ma connaissance.</p>
          <div className="relative flex gap-3">
            <Signature label="Rédacteur" name={author ? fullName(author) : undefined} date={formatDate(r.createdAt)} />
            <Signature label="Vérification procédure" name={checked ? dir.agentName(checked.by) : undefined} date={checked ? formatDate(checked.at) : undefined} />
            <Signature label="Magistrat (DOJ)" />
          </div>
          <SheetFooter form={`${service}-RA`} page={2} total={total - 1} />
        </Sheet>
      </PrintViewer>
    </>
  );
}
