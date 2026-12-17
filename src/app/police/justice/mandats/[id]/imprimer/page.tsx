import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/ui";
import { directory, formatDate, formatDateTime, fullName } from "@/lib/data";
import { WARRANT_DECISION, WARRANT_MENTIONS, WARRANT_TARGET, type ArrestReport, type WarrantRequest } from "@/lib/data/types";
import { get } from "@/lib/store";
import { requireMe } from "@/lib/me";
import { Block, DocBody, DocFooter, DocHeader, IdPhoto, Item, NAVY, Sheet, Signature } from "@/components/print/Sheet";
import { PrintViewer } from "@/components/print/PrintViewer";
import { discordDoc } from "@/lib/webhooks";

export const metadata: Metadata = { title: "Imprimer le mandat" };

/** Mandat accordé (ou exécuté) : le document officiel signé par le juge. */
export default async function WarrantPrintPage({ params }: PageProps<"/police/justice/mandats/[id]/imprimer">) {
  const { id } = await params;
  const [me, w] = await Promise.all([requireMe(), get<WarrantRequest>("warrant-request", id)]);
  if (!w) notFound();
  const back = <BackLink href={`/police/justice/mandats/${w.id}`} className="no-print">{w.number}</BackLink>;
  if (w.status !== "Accordé" && w.status !== "Exécuté")
    return (
      <>
        {back}
        <p className="card p-6 text-[14px] text-text-2">Ce mandat n&apos;est pas encore accordé : il s&apos;imprime une fois signé par un juge.</p>
      </>
    );
  const [dir, report] = await Promise.all([directory(), w.reportId ? get<ArrestReport>("report", w.reportId) : null]);
  const c = dir.citizen(w.citizenId);
  const granted = [...w.history].reverse().find((h) => h.action === "Mandat accordé par le juge");
  const judge = dir.agent(granted?.by);
  const prosecutor = dir.agent([...w.history].reverse().find((h) => h.action.startsWith("Validé par le parquet"))?.by);
  const requester = dir.agent(w.requestedBy);
  const executed = w.status === "Exécuté" ? [...w.history].reverse().find((h) => h.action === "Mandat exécuté") : undefined;
  const target = WARRANT_TARGET[w.kind];
  const service = requester?.service ?? me.service ?? "LSPD";
  const name = c ? fullName(c) : "Citoyen supprimé";

  return (
    <>
      {back}
      <PrintViewer
        discord={await discordDoc({ hook: "warrant", title: `${w.kind} · ${name}`, subject: name, reference: w.number, path: `/police/justice/mandats/${w.id}` })}
        fileName={`${w.kind} ${w.number} - ${name}`}
        title="Imprimer le mandat"
        pages={["le mandat"]}
        description="Le mandat signé par le juge, à présenter lors de l'interpellation ou de la perquisition."
      >
        <Sheet label="le mandat" className="!px-0 !py-0">
          <DocHeader service={service} title={w.kind} note={`Statut : ${w.status}`} reference={w.number} date={`Accordé le ${formatDate(granted?.at ?? w.requestedAt)}`} />
          <DocBody>
            <Block title="Personne visée">
              <div className="flex gap-4">
                <IdPhoto src={c?.photo} />
                <div className="grid flex-1 grid-cols-3 gap-x-4 gap-y-2.5">
                  <Item label="Nom complet">{name}</Item>
                  <Item label="Date de naissance">{c?.birthDate ? formatDate(c.birthDate) : undefined}</Item>
                  <Item label="Téléphone">{c?.phone}</Item>
                  <Item label="Adresse" wide>{c?.address}</Item>
                  {target && <Item label={target.label} tone={NAVY} wide>{w.place}</Item>}
                </div>
              </div>
            </Block>

            <Block title="Décision">
              <p className="text-[12px] leading-relaxed">
                Vu la demande de {requester ? `${requester.matricule} | ${fullName(requester)}` : "l'agent demandeur"}
                {prosecutor ? `, validée par le parquet (${fullName(prosecutor)})` : ""}, le juge
                {" "}{WARRANT_DECISION[w.kind](name)}
              </p>
              <p className="mt-2 rounded border-l-[3px] bg-[#f6f7f9] px-3 py-2 text-[12px] font-semibold" style={{ borderColor: NAVY }}>
                {w.reason}
              </p>
              {w.facts && <p className="mt-2 text-[11.5px] leading-relaxed whitespace-pre-line text-[#333]">{w.facts}</p>}
            </Block>

            <Block title="Références">
              <div className="grid grid-cols-3 gap-x-4 gap-y-2.5">
                <Item label="Demande">{formatDateTime(w.requestedAt)}</Item>
                <Item label="Accord du juge">{granted ? formatDateTime(granted.at) : undefined}</Item>
                <Item label="Rapport lié">{report?.number}</Item>
                {granted?.note && <Item label="Observations du juge" wide>{granted.note}</Item>}
                {executed && <Item label="Exécuté le" tone={NAVY}>{formatDateTime(executed.at)}</Item>}
              </div>
            </Block>

            <Block title="Mentions">
              <p className="text-[10.5px] leading-relaxed text-[#444]">
                {WARRANT_MENTIONS[w.kind]}
              </p>
            </Block>

            <div className="mt-2 flex gap-3 pb-2">
              <Signature label="Agent demandeur" name={requester ? fullName(requester) : undefined} date={formatDate(w.requestedAt)} font={requester?.profile?.signatureFont} />
              <Signature label="Juge" name={judge ? fullName(judge) : undefined} date={granted ? formatDate(granted.at) : undefined} font={judge?.profile?.signatureFont} stamp="/tampons/tampon-tribunal.svg" />
            </div>
          </DocBody>
          <DocFooter service={service} reference={w.number} />
        </Sheet>
      </PrintViewer>
    </>
  );
}
