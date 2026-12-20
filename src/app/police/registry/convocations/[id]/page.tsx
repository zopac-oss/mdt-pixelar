import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/ui";
import { formatDate, formatDateTime, fullName, getCitizen, listAgents, nowIso } from "@/lib/data";
import { get } from "@/lib/store";
import { getMe } from "@/lib/me";
import { summonsStatus, type SimpleEntry } from "../../simple";
import { Block, DocBody, DocFooter, DocHeader, IdPhoto, Item, NAVY, Sheet, Signature } from "@/components/print/Sheet";
import { PrintViewer } from "@/components/print/PrintViewer";
import { discordDoc } from "@/lib/webhooks";

export async function generateMetadata({ params }: PageProps<"/police/registry/convocations/[id]">): Promise<Metadata> {
  const e = await get<SimpleEntry>("summons", (await params).id);
  const c = e?.citizen ? await getCitizen(e.citizen) : null;
  return { title: { absolute: c ? `Convocation - ${fullName(c)}` : "Convocation" } };
}

export default async function SummonsPrintPage({ params }: PageProps<"/police/registry/convocations/[id]">) {
  const { id } = await params;
  const [e, now, me] = await Promise.all([get<SimpleEntry>("summons", id), nowIso(), getMe()]);
  if (!e) notFound();
  const [c, agents] = await Promise.all([e.citizen ? getCitizen(e.citizen) : null, listAgents()]);
  // La signature de l'agent émetteur, dans la police qu'il a choisie
  const issuer = agents.find((a) => a.matricule === e.createdBy?.split(" | ")[0]);
  const service = me?.service ?? "LSPD";
  const ref = `CV-${e.id.slice(0, 8).toUpperCase()}`;
  const when = e.at ? formatDateTime(new Date(e.at).toISOString()) : "—";

  return (
    <>
      <BackLink href={c ? `/police/citizens/${c.id}?tab=judiciaire` : "/police/registry/convocations"} className="no-print">
        {c ? fullName(c) : "Convocations"}
      </BackLink>
      <PrintViewer discord={await discordDoc({ hook: "summons", title: `Convocation · ${c ? fullName(c) : ref}`, subject: c ? fullName(c) : undefined, reference: ref, path: `/police/registry/convocations/${e.id}` })} fileName={`Convocation - ${c ? fullName(c) : ref}`} title="Imprimer la convocation" pages={["la convocation"]} description="La convocation officielle, à remettre au citoyen ou à lui envoyer.">
        <Sheet label="la convocation" className="!px-0 !py-0">
          <DocHeader service={service} title="Convocation" note={`Statut : ${summonsStatus(e, now)}`} reference={ref} date={`Établie le ${formatDate(e.createdAt)}`} />
          <DocBody>
            <Block title="Personne convoquée">
              <div className="flex gap-4">
                <IdPhoto src={c?.photo} />
                <div className="grid flex-1 grid-cols-3 gap-x-4 gap-y-2.5">
                  <Item label="Nom complet">{c ? fullName(c) : undefined}</Item>
                  <Item label="Date de naissance">{c?.birthDate ? formatDate(c.birthDate) : undefined}</Item>
                  <Item label="Téléphone">{c?.phone}</Item>
                  <Item label="Adresse" wide>{c?.address}</Item>
                </div>
              </div>
            </Block>

            <Block title="Objet">
              <p className="text-[12px] leading-relaxed">
                {c ? (c.sex === "Femme" ? "Madame " : "Monsieur ") + fullName(c) : "La personne désignée ci-dessus"} est convoqué{c?.sex === "Femme" ? "e" : ""} par le service de police au motif suivant :
              </p>
              <p className="mt-2 rounded border-l-[3px] bg-[#f6f7f9] px-3 py-2 text-[12px] font-semibold" style={{ borderColor: NAVY }}>
                {e.reason}
              </p>
            </Block>

            <Block title="Rendez-vous">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                <Item label="Date et heure" tone={NAVY}>{when}</Item>
                <Item label="Lieu" tone={NAVY}>{e.place}</Item>
                {e.note && <Item label="Précisions" wide>{e.note}</Item>}
              </div>
            </Block>

            <Block title="Mentions">
              <p className="text-[10.5px] leading-relaxed text-[#444]">
                La personne convoquée doit se présenter à l&apos;heure indiquée muni d&apos;une pièce d&apos;identité. En cas d&apos;empêchement, elle prévient le service au plus tôt. Une absence sans motif peut donner lieu à un mandat.
              </p>
            </Block>

            <div className="mt-2 flex gap-3 pb-2">
              <Signature label="Agent émetteur" name={e.createdBy?.split(" | ")[1]} date={formatDate(e.createdAt)} font={issuer?.profile?.signatureFont} />
              <Signature label="Cachet du service" />
            </div>
          </DocBody>
          <DocFooter service={service} reference={ref} />
        </Sheet>
      </PrintViewer>
      <p className="no-print mt-3 text-[12px] text-text-3">Édité le {formatDate(now)}.</p>
    </>
  );
}
