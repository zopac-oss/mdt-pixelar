/* Extrait de casier judiciaire au format officiel (seul ou dans le dossier d'arrestation). */
import { ageAt, formatDate, fullName, getCharge, sentence, type ArrestReport, type Citizen, type Warrant } from "@/lib/data";
import type { Me } from "@/lib/me";
import { prisonEnd, type SimpleEntry } from "@/app/police/registry/simple";
import { Block, DocBody, DocFooter, DocHeader, IdPhoto, Item, NAVY, Sheet, Signature } from "./Sheet";

const money = (n: number) => `${n.toLocaleString("fr-FR")} $`;

export function RecordDoc({
  c,
  record,
  warrants,
  prison,
  tickets,
  now,
  me,
  reference,
  label = "le casier",
}: {
  c: Citizen;
  /** Rapports jugés, du plus ancien au plus récent. */
  record: ArrestReport[];
  /** Mandats actifs. */
  warrants: Warrant[];
  prison: SimpleEntry[];
  tickets: SimpleEntry[];
  now: string;
  me: Me | null;
  reference: string;
  label?: string;
}) {
  const service = me?.service ?? "LSPD";
  const totals = record.reduce(
    (t, r) => {
      const s = sentence(r);
      return { fine: t.fine + s.fine, minutes: t.minutes + s.minutes };
    },
    { fine: 0, minutes: 0 },
  );
  const th = "py-1.5 pr-2 text-left text-[8.5px] font-semibold tracking-[0.12em] text-[#8a7d5c]";

  return (
    <Sheet label={label} className="!px-0 !py-0">
      <DocHeader service={service} title="Extrait de casier judiciaire" note={`Édité par ${me ? `${me.matricule} | ${me.firstName} ${me.lastName}` : "—"}`} reference={reference} date={`Édité le ${formatDate(now)}`} />
      <DocBody>
        <Block title="Identité">
          <div className="flex gap-4">
            <IdPhoto src={c.photo} w={72} h={88} />
            <div className="grid flex-1 grid-cols-4 gap-x-4 gap-y-2.5">
              <Item label="Nom complet">{fullName(c)}</Item>
              <Item label="Date de naissance">{c.birthDate ? `${formatDate(c.birthDate)} (${ageAt(c.birthDate, now)} ans)` : undefined}</Item>
              <Item label="Sexe">{c.sex === "Homme" ? "Masculin" : "Féminin"}</Item>
              <Item label="Téléphone">{c.phone}</Item>
              <Item label="Emploi">{c.job}</Item>
              <Item label="Appartenance">{c.affiliation}</Item>
              <Item label="Adresse" wide>{c.address}</Item>
            </div>
          </div>
        </Block>

        <Block title="Mandats actifs" accent="#c0262d" long>
          {warrants.length ? (
            <ul className="space-y-1.5">
              {warrants.map((w) => (
                <li key={w.id} className="rounded border border-[#f3c9c9] bg-[#fdf1f1] px-3 py-1.5">
                  <b className="text-[#b42318]">Recherché</b> · {w.reason} · émis par {w.issuedBy} le {formatDate(w.issuedAt)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[#777]">Aucun mandat actif.</p>
          )}
        </Block>

        <Block title="Condamnations" long>
          {record.length ? (
            <table className="w-full border-collapse text-[10.5px]">
              <thead>
                <tr className="bg-[#f3efe6]">
                  <th className={`${th} pl-2`}>DATE</th>
                  <th className={th}>RAPPORT</th>
                  <th className={th}>CHEFS D&apos;INCULPATION</th>
                  <th className={`${th} text-right`}>AMENDE</th>
                  <th className={`${th} text-right`}>PEINE</th>
                </tr>
              </thead>
              <tbody>
                {record.map((r) => {
                  const s = sentence(r);
                  return (
                    <tr key={r.id} className="border-b border-[#eceef2] align-top">
                      <td className="py-1.5 pr-2 pl-2">{formatDate(r.createdAt)}</td>
                      <td className="py-1.5 pr-2 font-mono">{r.number}</td>
                      <td className="py-1.5 pr-2">
                        {r.charges
                          .map((ch) => {
                            const g = getCharge(ch.code);
                            return g ? `${ch.count > 1 ? `${ch.count} × ` : ""}${g.label}` : ch.code;
                          })
                          .join(" ; ")}
                      </td>
                      <td className="py-1.5 pr-2 text-right">{money(s.fine)}</td>
                      <td className="py-1.5 text-right">{s.minutes} min</td>
                    </tr>
                  );
                })}
                <tr className="font-bold" style={{ color: NAVY }}>
                  <td colSpan={3} className="py-2 pl-2">
                    Total · {record.length} condamnation{record.length > 1 ? "s" : ""}
                  </td>
                  <td className="py-2 pr-2 text-right">{money(totals.fine)}</td>
                  <td className="py-2 text-right">{totals.minutes} min</td>
                </tr>
              </tbody>
            </table>
          ) : (
            <p className="text-[#777]">Casier vierge.</p>
          )}
        </Block>

        {!!prison.length && (
          <Block title="Prison fédérale" long>
            <ul className="space-y-1">
              {prison.map((p) => (
                <li key={p.id}>
                  Du {formatDate(p.createdAt)} au {formatDate(prisonEnd(p))} ({p.days} jours) · {p.reason}
                  {p.report && <span className="font-mono"> · {p.report}</span>}
                </li>
              ))}
            </ul>
          </Block>
        )}

        {!!tickets.length && (
          <Block title="Tickets routiers" long>
            <ul className="space-y-1">
              {tickets.map((t) => {
                const ch = getCharge(t.charge ?? "");
                return (
                  <li key={t.id}>
                    {formatDate(t.createdAt)} · {ch?.label ?? t.charge} · {ch ? money(ch.fine) : ""} · {t.status}
                  </li>
                );
              })}
            </ul>
          </Block>
        )}

        <div className="mt-2 flex gap-3 pb-2">
          <Signature label="Agent qui délivre l'extrait" name={me ? `${me.firstName} ${me.lastName}` : undefined} date={formatDate(now)} font={me?.signatureFont} />
          <Signature label="Cachet du service" />
        </div>
      </DocBody>
      <DocFooter service={service} reference={reference} />
    </Sheet>
  );
}
