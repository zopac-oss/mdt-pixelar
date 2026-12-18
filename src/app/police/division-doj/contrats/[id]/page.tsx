import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { get } from "@/lib/store";
import { commands, requireMe } from "@/lib/me";
import { formatDate } from "@/lib/data";
import { Gate } from "@/components/Gate";
import { BackLink } from "@/components/ui";
import { ConfirmAction } from "@/components/ConfirmAction";
import { PrintViewer } from "@/components/print/PrintViewer";
import { Block, DocBody, DocFooter, DocHeader, Item, Sheet, Signature } from "@/components/print/Sheet";
import { deleteBizContract, setBizContractStatus } from "../actions";
import { CONTRACT_STATES, contractArticles, contractPlainText, type BizContract } from "../model";
import { CopyText } from "../CopyText";

export const metadata: Metadata = { title: "Contrat d'entreprise" };

const day = (d?: string) => (d ? formatDate(d) : "—");

async function Contract({ id }: { id: string }) {
  const [c, me] = await Promise.all([get<BizContract>("biz-contract", id), requireMe()]);
  if (!c) notFound();
  return (
    <>
      <BackLink href="/police/division-doj/contrats" className="no-print">Contrats d&apos;entreprise</BackLink>
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <CopyText text={contractPlainText(c)} />
        <div className="flex gap-1 rounded-md border border-line bg-panel p-0.5">
          {CONTRACT_STATES.map((s) => (
            <ConfirmAction key={s} action={setBizContractStatus.bind(null, c.id, s)} className={`h-8 rounded-[5px] px-3 text-[12.5px] ${c.status === s ? "bg-accent-soft text-text" : "text-text-2 hover:text-text"}`}>
              {s}
            </ConfirmAction>
          ))}
        </div>
        {commands(me, "DOJ Division") && (
          <ConfirmAction danger action={deleteBizContract.bind(null, c.id)} ask={`Supprimer le contrat ${c.number} ? Une copie reste dans le journal.`} label="Supprimer le contrat">
            <Trash2 aria-hidden className="size-4" />
          </ConfirmAction>
        )}
      </div>
      <PrintViewer fileName={`Contrat ${c.number} - ${c.company} - ${c.employee}`} title="Contrat de travail" pages={["le contrat"]} description={`${c.company} · ${c.employee} · ${c.position}. Filigrane et tampon de la DOJ Division.`}>
        <Sheet label="le contrat">
          <DocHeader service="LSPD" title="Contrat de travail" note={`${c.company} · ${c.kind} · visé par la DOJ Division`} reference={c.number} date={formatDate(c.createdAt)} />
          <DocBody>
            <Block title="Résumé">
              <div className="grid grid-cols-3 gap-x-4 gap-y-2.5">
                <Item label="Entreprise">{c.company}</Item>
                <Item label="Représentant">{c.employer}</Item>
                <Item label="Employé">{c.employee}</Item>
                <Item label="Poste">{c.position}</Item>
                <Item label="Contrat">{c.kind}</Item>
                <Item label="Salaire">{`${c.salary.toLocaleString("fr-FR")} $ ${c.pay}`}</Item>
                <Item label="Début">{day(c.start)}</Item>
                <Item label="Fin">{c.kind === "CDI" ? "Indéterminée" : day(c.end)}</Item>
                <Item label="Statut">{c.status}</Item>
              </div>
            </Block>
            {contractArticles(c).map((a) => (
              <Block key={a.title} title={a.title} long>
                <p className="text-[11px] leading-relaxed whitespace-pre-line">{a.text}</p>
              </Block>
            ))}
            <div className="flex gap-4 py-6">
              <Signature label="L'employeur" name={c.employer} date={formatDate(c.createdAt)} stamp="" />
              <Signature label="L'employé" name={c.employee} date={formatDate(c.createdAt)} stamp="" />
              <Signature label="Visa DOJ Division" name={c.createdBy.split("|")[1]?.trim()} date={formatDate(c.createdAt)} />
            </div>
          </DocBody>
          <DocFooter service="LSPD" reference={c.number} />
        </Sheet>
      </PrintViewer>
    </>
  );
}

export default async function BizContractPage({ params }: PageProps<"/police/division-doj/contrats/[id]">) {
  const { id } = await params;
  return (
    <Suspense fallback={null}>
      <Gate rule="review">
        <Contract id={id} />
      </Gate>
    </Suspense>
  );
}
