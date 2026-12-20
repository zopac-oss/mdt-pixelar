import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ageAt, directory, formatDate, formatDateTime, fullName, getCharge, listBracelets, listSimple, listWarrants } from "@/lib/data";
import { get } from "@/lib/store";
import type { AgentProfile } from "@/lib/unit";
import { BackLink } from "@/components/ui";
import { PrintViewer } from "@/components/print/PrintViewer";
import { discordDoc } from "@/lib/webhooks";
import { Block, DocBody, DocFooter, DocHeader, IdPhoto, Item, Sheet, Signature } from "@/components/print/Sheet";
import { prisonEnd } from "../../../simple";

/** Les registres imprimables ici (plaintes, dépositions et convocations ont leur propre page). */
const KINDS = {
  ticket: { title: "Avis de contravention", back: "/police/registry/tickets", list: "Tickets routiers", prefix: "TK", who: "Contrevenant" },
  prison: { title: "Ordre d'incarcération fédérale", back: "/police/registry/prison", list: "Prison fédérale", prefix: "PF", who: "Détenu" },
  warrant: { title: "Mandat d'arrêt", back: "/police/registry/warrants", list: "Mandats", prefix: "MA", who: "Personne recherchée" },
  bracelet: { title: "Placement sous bracelet électronique", back: "/police/registry/bracelets", list: "Bracelets", prefix: "BE", who: "Personne placée" },
} as const;
type Kind = keyof typeof KINDS;

type Doc = { citizenId?: string; agentId?: string; date: string; status: string; details: [string, string | undefined][]; text?: string; textTitle?: string };

async function load(kind: string, id: string): Promise<Doc | null> {
  if (kind === "ticket" || kind === "prison") {
    const e = (await listSimple(kind)).find((x) => x.id === id);
    if (!e) return null;
    if (kind === "ticket") {
      const c = e.charge ? getCharge(e.charge.split(" · ")[0].trim()) : undefined;
      return {
        citizenId: e.citizen, agentId: e.createdBy, date: e.createdAt, status: e.status,
        details: [["Infraction", c ? `${c.ref ?? c.code} - ${c.label}` : e.charge], ["Montant", c ? `${c.fine.toLocaleString("fr-FR")} $` : undefined], ["Lieu", e.place], ["Plaque", e.plate], ["Date", formatDateTime(e.createdAt)], ["Statut", e.status]],
        text: e.note, textTitle: "Observations",
      };
    }
    return {
      citizenId: e.citizen, agentId: e.createdBy, date: e.createdAt, status: e.status,
      details: [["Durée", `${e.days} jour${Number(e.days) > 1 ? "s" : ""}`], ["Entrée", formatDateTime(e.createdAt)], ["Sortie prévue", formatDateTime(prisonEnd(e))], ["Rapport lié", e.report], ["Statut", e.status]],
      text: [e.reason, e.note].filter(Boolean).join("\n\n"), textTitle: "Motif de l'incarcération",
    };
  }
  if (kind === "warrant") {
    const w = (await listWarrants()).find((x) => x.id === id);
    if (!w) return null;
    return { citizenId: w.citizenId, agentId: w.issuedBy, date: w.issuedAt, status: w.status, details: [["Émis le", formatDateTime(w.issuedAt)], ["Statut", w.status]], text: w.reason, textTitle: "Motif du mandat" };
  }
  if (kind === "bracelet") {
    const b = (await listBracelets()).find((x) => x.id === id);
    if (!b) return null;
    const hours = Math.max(1, Math.round((new Date(b.endsAt).getTime() - new Date(b.startedAt).getTime()) / 3600000));
    return { citizenId: b.citizenId, agentId: b.agentId, date: b.startedAt, status: b.status, details: [["N° de série", b.serial ?? "—"], ["Pose", formatDateTime(b.startedAt)], ["Fin", formatDateTime(b.endsAt)], ["Durée", `${hours} h`], ["Rapport lié", b.report], ["Statut", b.status]], text: b.reason, textTitle: "Motifs" };
  }
  return null;
}

export async function generateMetadata({ params }: PageProps<"/police/registry/imprimer/[kind]/[id]">): Promise<Metadata> {
  const { kind, id } = await params;
  if (!(kind in KINDS)) return { title: "Document introuvable" };
  const [doc, dir] = await Promise.all([load(kind, id), directory()]);
  return { title: { absolute: doc ? `${KINDS[kind as Kind].title} - ${dir.citizenName(doc.citizenId)}` : "Document introuvable" } };
}

export default async function PrintEntryPage({ params }: PageProps<"/police/registry/imprimer/[kind]/[id]">) {
  const { kind, id } = await params;
  if (!(kind in KINDS)) notFound();
  const k = KINDS[kind as Kind];
  const [doc, dir] = await Promise.all([load(kind, id), directory()]);
  if (!doc) notFound();
  const c = dir.citizen(doc.citizenId);
  // L'agent est noté par son identifiant ou par « matricule | Prénom Nom » (contraventions, prison, mandats)
  const agent = dir.agent(doc.agentId) ?? (doc.agentId ? dir.agents.find((a) => a.matricule === doc.agentId!.split("|")[0].trim()) : undefined);
  const profile = agent ? await get<AgentProfile>("agent", agent.id) : null;
  const name = c ? fullName(c) : "Citoyen supprimé";
  const reference = `${k.prefix}-${id.slice(0, 8).toUpperCase()}`;
  const service = agent?.service ?? "LSPD";
  return (
    <>
      <BackLink href={k.back} className="no-print">{k.list}</BackLink>
      <PrintViewer discord={await discordDoc({ hook: kind === "warrant" ? "warrant" : "registry", title: `${k.title} · ${name}`, subject: name, reference, path: k.back })} fileName={`${k.title} - ${name}`} title={`Imprimer : ${k.title.toLowerCase()}`} pages={["le document"]} description="Document officiel, prêt à imprimer ou à enregistrer en PDF.">
        <Sheet label="le document">
          <DocHeader service={service} title={k.title} reference={reference} date={formatDate(doc.date)} />
          <DocBody>
            <Block title={k.who}>
              <div className="flex gap-4">
                <IdPhoto src={c?.photo} />
                <div className="grid flex-1 grid-cols-3 gap-x-4 gap-y-2.5">
                  <Item label="Nom et prénom">{name}</Item>
                  <Item label="Date de naissance">{c ? `${formatDate(c.birthDate)} (${ageAt(c.birthDate, doc.date)} ans)` : undefined}</Item>
                  <Item label="Sexe">{c?.sex}</Item>
                  <Item label="Téléphone">{c?.phone}</Item>
                  <Item label="Profession">{c?.job}</Item>
                  <Item label="Adresse">{c?.address}</Item>
                </div>
              </div>
            </Block>
            <Block title="Détails">
              <div className="grid grid-cols-3 gap-x-4 gap-y-2.5">
                {doc.details.map(([label, v]) => <Item key={label} label={label}>{v}</Item>)}
                {agent && <Item label="Agent">{dir.agentName(agent.id)}</Item>}
              </div>
            </Block>
            {doc.textTitle && (
              <Block title={doc.textTitle} long>
                <p className="text-[11px] leading-relaxed whitespace-pre-line">{doc.text || "N/A"}</p>
              </Block>
            )}
            <div className="flex gap-4 py-6">
              <Signature label="Signature de l'agent" name={agent ? fullName(agent) : undefined} date={formatDate(doc.date)} font={profile?.signatureFont} />
              <Signature label={`Signature : ${k.who.toLowerCase()}`} />
            </div>
          </DocBody>
          <DocFooter service={service} reference={reference} />
        </Sheet>
      </PrintViewer>
    </>
  );
}
