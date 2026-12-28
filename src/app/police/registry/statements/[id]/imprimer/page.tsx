import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ageAt, directory, formatDate, formatDateTime, fullName, listGroups, listStatements } from "@/lib/data";
import { get } from "@/lib/store";
import type { AgentProfile } from "@/lib/unit";
import type { Statement } from "@/lib/data/types";
import { BackLink } from "@/components/ui";
import { PrintViewer } from "@/components/print/PrintViewer";
import { discordDoc } from "@/lib/webhooks";
import { Block, DocBody, DocFooter, DocHeader, IdPhoto, Item, Sheet, Signature } from "@/components/print/Sheet";

const TITLES: Record<Statement["kind"], string> = {
  Interrogatoire: "Rapport d'interrogatoire",
  Déposition: "Procès-verbal de déposition",
  Plainte: "Procès-verbal de plainte",
};
const BACK: Record<Statement["kind"], string> = {
  Interrogatoire: "/police/registry/interrogations",
  Déposition: "/police/registry/depositions",
  Plainte: "/police/registry/complaints",
};

const isHtml = (v?: string) => !!v && /<\/?[a-z][\s\S]*>/i.test(v);

async function load(id: string) {
  const [all, dir] = await Promise.all([listStatements(), directory()]);
  const s = all.find((x) => x.id === id);
  return { s, dir, c: s ? dir.citizen(s.citizenId) : undefined };
}

export async function generateMetadata({ params }: PageProps<"/police/registry/statements/[id]/imprimer">): Promise<Metadata> {
  const { s, c } = await load((await params).id);
  return { title: { absolute: s ? `${TITLES[s.kind]}${c ? ` - ${fullName(c)}` : ""}` : "Document introuvable" } };
}

/** Impression (ou PDF) d'un interrogatoire, d'une déposition ou d'une plainte. */
export default async function PrintStatementPage({ params, searchParams }: PageProps<"/police/registry/statements/[id]/imprimer">) {
  const { id } = await params;
  const from = String((await searchParams).retour ?? "");
  const [{ s, dir, c }, groups] = await Promise.all([load(id), listGroups()]);
  if (!s) notFound();
  const agent = dir.agent(s.agentId);
  const profile = agent ? await get<AgentProfile>("agent", s.agentId) : null;
  const group = groups.find((g) => g.id === s.groupId);
  const title = TITLES[s.kind];
  const name = c ? fullName(c) : "Citoyen supprimé";
  const reference = `${s.kind === "Interrogatoire" ? "INT" : s.kind === "Déposition" ? "DEP" : "PLT"}-${s.id.slice(0, 8).toUpperCase()}`;
  const service = agent?.service ?? "LSPD";
  return (
    <>
      <BackLink href={from.startsWith("/police/") ? from : BACK[s.kind]} className="no-print">{s.kind === "Interrogatoire" ? "Interrogatoires" : s.kind === "Déposition" ? "Dépositions" : "Plaintes"}</BackLink>
      <PrintViewer discord={await discordDoc({ hook: s.kind === "Plainte" ? "complaint" : s.kind === "Déposition" ? "deposition" : "interrogation", title: `${title} · ${name}`, subject: name, reference, path: BACK[s.kind] })} fileName={`${title} - ${name}`} title={`Imprimer : ${title.toLowerCase()}`} pages={["le document"]} description="Identité, déroulement et déclaration, signés par l'agent.">
        <Sheet label="le document">
          <DocHeader service={service} title={title} reference={reference} date={formatDate(s.date)} />
          <DocBody>
            <Block title={s.kind === "Plainte" ? "Plaignant" : "Personne entendue"}>
              <div className="flex gap-4">
                <IdPhoto src={c?.photo} />
                <div className="grid flex-1 grid-cols-3 gap-x-4 gap-y-2.5">
                  <Item label="Nom et prénom">{name}</Item>
                  <Item label="Date de naissance">{c ? `${formatDate(c.birthDate)} (${ageAt(c.birthDate, s.date)} ans)` : undefined}</Item>
                  <Item label="Sexe">{c?.sex}</Item>
                  <Item label="Téléphone">{c?.phone}</Item>
                  <Item label="Profession">{c?.job}</Item>
                  <Item label="Adresse">{c?.address}</Item>
                </div>
              </div>
            </Block>
            <Block title="Déroulement">
              <div className="grid grid-cols-3 gap-x-4 gap-y-2.5">
                <Item label="Date et heure">{formatDateTime(s.date)}</Item>
                <Item label="Agent">{dir.agentName(s.agentId)}</Item>
                <Item label={s.kind === "Plainte" ? "Type" : "Qualité"}>{s.role ?? s.kind}</Item>
                {group && <Item label="Groupuscule lié">{group.name}</Item>}
                {s.kind === "Plainte" && <Item label="Mis en cause">{s.accusedId ? dir.citizenName(s.accusedId) : "Non désigné"}</Item>}
              </div>
            </Block>
            <Block title={s.kind === "Interrogatoire" ? (s.qa ? "Questions et réponses" : "Retranscription") : "Déclaration"} long>
              {s.qa ? (
                <ol className="space-y-2.5">
                  {s.qa.map((p, i) => (
                    <li key={i} className="text-[11px] leading-relaxed">
                      <p className="font-semibold">Q{i + 1}. {p.q}</p>
                      <p className="pl-4 whitespace-pre-line text-[#333]">R. {p.a || "(pas de réponse)"}</p>
                    </li>
                  ))}
                </ol>
              ) : isHtml(s.summary) ? (
                <div className="rich text-[11px] leading-relaxed" dangerouslySetInnerHTML={{ __html: s.summary }} />
              ) : (
                <p className="text-[11px] leading-relaxed whitespace-pre-line">{s.summary}</p>
              )}
            </Block>
            {!!s.photos?.length && (
              <Block title="Photos jointes">
                <div className="grid grid-cols-2 gap-3">
                  {s.photos.map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={p} alt={`Photo ${i + 1}`} className="max-h-[300px] w-full rounded border border-[#e3e5ea] object-contain" />
                  ))}
                </div>
              </Block>
            )}
            <div className="flex gap-4 py-6">
              <Signature label="Signature de l'agent" name={agent ? fullName(agent) : undefined} date={formatDate(s.date)} font={profile?.signatureFont} />
              <Signature label={s.kind === "Plainte" ? "Signature du plaignant" : "Signature de la personne entendue"} />
            </div>
          </DocBody>
          <DocFooter service={service} reference={reference} />
        </Sheet>
      </PrintViewer>
    </>
  );
}