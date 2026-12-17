import { Block, DocBody, DocFooter, DocHeader, Item, NAVY, Sheet, Signature } from "@/components/print/Sheet";
import { ARTICLES, type Person } from "@/lib/contract";
import { formatDate } from "@/lib/data";

/** Le contrat de travail, tel qu'il s'imprime. `agentSigned` vide : la case de l'agent attend sa signature. */
export function ContractDoc({ agent, captain, service, date, reference, agentSigned }: { agent: Person; captain: Person | null; service: string; date: string; reference: string; agentSigned: boolean }) {
  return (
    <Sheet label="le contrat" className="!px-0 !py-0">
      <DocHeader service={service} title="Contrat de travail" note="Engagement au sein du service" reference={reference} date={formatDate(date)} />
      <DocBody>
        <Block title="Entre les soussignés">
          <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
            <Item label="L'employeur">Los Santos Police Department</Item>
            <Item label="Représenté par">{captain ? `${captain.matricule} | ${captain.name}, ${captain.grade}` : "Le Captain"}</Item>
            <Item label="L'agent" tone={NAVY}>{agent.name}</Item>
            <Item label="Matricule · grade">{`${agent.matricule} · ${agent.grade}`}</Item>
          </div>
        </Block>
        <Block title="Conditions" long>
          <ol className="space-y-2">
            {ARTICLES.map((a, i) => (
              <li key={a.title} className="text-[11.5px] leading-relaxed">
                <span className="font-semibold" style={{ color: NAVY }}>Article {i + 1} · {a.title}. </span>
                {a.text}
              </li>
            ))}
          </ol>
        </Block>
        <p className="mt-4 text-[11px] text-[#555]">Fait à Los Santos, le {formatDate(date)}. Signatures précédées de la mention « lu et approuvé ».</p>
        <div className="mt-3 flex gap-4">
          <Signature label="L'agent, lu et approuvé" name={agentSigned ? agent.name : undefined} date={agentSigned ? formatDate(date) : undefined} font={agent.font} stamp="" />
          <Signature label={`Pour le LSPD, le ${captain?.grade ?? "Captain"}`} name={captain?.name} date={formatDate(date)} font={captain?.font} stamp="/tampons/tampon-command-staff.svg" />
        </div>
      </DocBody>
      <DocFooter service={service} reference={reference} />
    </Sheet>
  );
}
