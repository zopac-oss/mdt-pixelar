import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ageAt, directory, formatDate, formatDateTime, fullName, getCharge, getIncident, getReport, nowIso, qualification, sentence } from "@/lib/data";
import { Seal, SERVICE_NAMES, Sheet } from "@/components/print/Sheet";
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

  return (
    <>
      <Link href={`/police/registry/arrest-reports/${r.id}`} className="no-print mb-3 inline-flex text-[13px] text-text-3 hover:text-text-2">
        ← {r.number}
      </Link>
      <PrintViewer title="Imprimer le rapport" pages={["la page de garde", "le rapport"]} description="Une page de garde, puis le rapport officiel. À l'impression, il se répartit sur autant de pages A4 que nécessaire.">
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

        {/* Le rapport : document officiel, comme sur le MDT */}
        <Sheet label="le rapport" className="!px-0 !py-0">
          <div className="h-[5px] bg-[#1d3a8a]" />
          <header className="flex items-start gap-4 border-b border-[#e3e5ea] px-[44px] py-6">
            <Seal service={service} size={58} />
            <div className="flex-1">
              <p className="text-[9px] font-semibold tracking-[0.22em] text-[#1d3a8a]">{(SERVICE_NAMES[service] ?? service).toUpperCase()}</p>
              <p className="text-[19px] font-bold">
                Rapport d&apos;Arrestation <span className="text-[11px] font-semibold text-[#555]">{service}</span>
              </p>
              {checked && <p className="text-[9.5px] text-[#555]">Validé par {dir.agentName(checked.by)} · {formatDateTime(checked.at)}</p>}
              <p className="text-[10px] text-[#777]">Service de police de San Andreas — Document officiel</p>
            </div>
            <div className="text-right">
              <p className="text-[8px] font-semibold tracking-[0.18em] text-[#888]">N° DE RÉFÉRENCE</p>
              <p className="mt-1 rounded border border-[#d5d8de] bg-[#f6f7f9] px-3 py-1 font-mono text-[11px] font-semibold">{r.number}</p>
              <p className="mt-1 text-[9px] text-[#888]">Rédigé le {formatDateTime(r.createdAt)}</p>
            </div>
          </header>

          <div className="flex-1 px-[44px]">
            <Block title={people.length > 1 ? "Informations des suspects" : "Informations du suspect"}>
              <div className="space-y-4">
                {people.map((c) => (
                  <div key={c.id} className="flex gap-4">
                    {c.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.photo} alt="" className="h-[72px] w-[60px] shrink-0 rounded object-cover" />
                    ) : (
                      <span className="grid h-[72px] w-[60px] shrink-0 place-items-center rounded bg-[#eef0f3] text-[9px] text-[#999]">Photo</span>
                    )}
                    <div className="grid flex-1 grid-cols-4 gap-x-4 gap-y-2.5">
                      <Item label="Nom complet">{fullName(c)}</Item>
                      <Item label="Date de naissance">{c.birthDate ? `${formatDate(c.birthDate)} (${ageAt(c.birthDate, now)} ans)` : undefined}</Item>
                      <Item label="Sexe">{c.sex === "Homme" ? "Masculin" : "Féminin"}</Item>
                      <Item label="Ethnie">{c.ethnicity}</Item>
                      <Item label="Téléphone">{c.phone}</Item>
                      <Item label="Emploi">{c.job}</Item>
                      <Item label="Adresse" wide>{c.address}</Item>
                    </div>
                  </div>
                ))}
                {!people.length && <p className="text-[#777]">Aucun individu renseigné.</p>}
              </div>
            </Block>

            <Block title="Détails de l'arrestation">
              <div className="grid grid-cols-3 gap-x-4 gap-y-2.5">
                <Item label="Date de l'arrestation">{formatDateTime(r.createdAt)}</Item>
                <Item label="Motif de l'incident">{incident?.title ?? r.title}</Item>
                <Item label="Lieu">{incident?.location}</Item>
                <Item label="Officier rédacteur">{author ? `${author.matricule} | ${fullName(author)}` : r.authorId}</Item>
                <Item label="Amende totale" tone="#c0262d">{money(s.fine)}</Item>
                <Item label="Temps de cellule" tone="#c05a12">{s.minutes} min</Item>
                <Item label="Agents mobilisés" wide>{r.agentIds.map((a) => dir.agentName(a)).join(", ")}</Item>
                <Item label="Objets saisis" wide>{r.seized?.length ? r.seized.map((z) => `${z.qty} ${z.item}`).join(", ") : "Aucun"}</Item>
              </div>
            </Block>

            <Block title="Qualification des faits">
              <span className="inline-block rounded bg-[#fde8e8] px-2.5 py-1 text-[10.5px] font-semibold text-[#b42318]">{qualification(r)}</span>
            </Block>

            {!!r.weapons?.length && (
              <Block title="Armes saisies">
                <table className="w-full border-collapse text-[10.5px]">
                  <thead>
                    <tr className="bg-[#f3efe6] text-left text-[8.5px] font-semibold tracking-[0.12em] text-[#8a7d5c]">
                      <th className="px-3 py-1.5">ARME</th>
                      <th className="px-3 py-1.5">NUMÉRO DE SÉRIE</th>
                      <th className="px-3 py-1.5">UTILISÉE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.weapons.map((w, i) => (
                      <tr key={i} className="bg-[#fbf8f1]">
                        <td className="px-3 py-1.5">{w.type}</td>
                        <td className="px-3 py-1.5 font-mono">{w.serial || "Inconnu"}</td>
                        <td className="px-3 py-1.5">{w.used ? "Oui" : "Non"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Block>
            )}

            <Block title="Chefs d'inculpation" accent="#c0262d">
              <ul className="space-y-1.5">
                {lines.map((l) => (
                  <li key={l.code}>
                    {l.label}
                    {l.count > 1 && ` (x${l.count})`}
                    {l.note && <span className="block text-[9px] text-[#888]">{l.note}</span>}
                  </li>
                ))}
              </ul>
              {(qualification(r) === "Délit majeur" || qualification(r) === "Crime") && (
                <p className="mt-3 rounded border border-[#f2d27a] bg-[#fff8e1] px-3 py-2 font-semibold text-[#7a4b00]">
                  {qualification(r)} constaté. Le DOJ doit être prévenu.
                </p>
              )}
            </Block>

            <Block title="Corps du rapport">
              <p className="text-[10.5px] leading-[1.6] whitespace-pre-line">{r.facts?.trim() || "Non rédigé."}</p>
            </Block>

            <Block title="Historique du rapport">
              <ul className="space-y-1 text-[9.5px] text-[#555]">
                {(r.history ?? []).map((h, i) => (
                  <li key={i}>
                    <b className="text-[#222]">{h.action}</b> · {dir.agentName(h.by)} · {formatDateTime(h.at)}
                  </li>
                ))}
                {!r.history?.length && (
                  <li>
                    Rapport créé · {dir.agentName(r.authorId)} · {formatDateTime(r.createdAt)}
                  </li>
                )}
              </ul>
            </Block>
          </div>

          <footer className="mt-6 border-t border-[#e3e5ea] px-[44px] py-4 text-center">
            <p className="text-[9px] font-semibold tracking-[0.2em] text-[#1d3a8a]">SERVICE DE POLICE DE SAN ANDREAS</p>
            <p className="mt-0.5 text-[8.5px] text-[#888]">
              {SERVICE_NAMES[service] ?? service} · Document officiel · REF : {r.number}
            </p>
          </footer>
        </Sheet>
      </PrintViewer>
    </>
  );
}

function Block({ title, accent = "#1d3a8a", children }: { title: string; accent?: string; children: React.ReactNode }) {
  return (
    <section className="break-inside-avoid border-b border-[#eceef2] py-5 last:border-0">
      <h3 className="mb-3 border-l-2 pl-2 text-[9px] font-semibold tracking-[0.16em] text-[#777]" style={{ borderColor: accent }}>
        {title.toUpperCase()}
      </h3>
      {children}
    </section>
  );
}

function Item({ label, children, tone, wide }: { label: string; children?: React.ReactNode; tone?: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-full" : undefined}>
      <p className="text-[8px] font-semibold tracking-[0.12em] text-[#999]">{label.toUpperCase()}</p>
      <p className="mt-0.5 text-[11px]" style={tone ? { color: tone, fontWeight: 600 } : undefined}>
        {children || "N/A"}
      </p>
    </div>
  );
}
