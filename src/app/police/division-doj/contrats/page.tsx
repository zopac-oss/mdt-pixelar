import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { FilePlus2 } from "lucide-react";
import { fullName, listCitizens, listSimple } from "@/lib/data";
import { list } from "@/lib/store";
import { Gate } from "@/components/Gate";
import { Modal } from "@/components/Modal";
import { CitizenCombo } from "@/components/CitizenCombo";
import { ActionForm } from "@/components/ActionForm";
import { Input, Select, Textarea } from "@/components/form";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { createBizContract } from "./actions";
import { CONTRACT_KINDS, PAY_RHYTHMS, type BizContract } from "./model";

export const metadata: Metadata = { title: "Contrats d'entreprise" };

const tone = (s: BizContract["status"]) => (s === "Actif" ? "ok" : s === "Rompu" ? "danger" : "neutral");

async function Contracts() {
  const [contracts, companies, citizens] = await Promise.all([list<BizContract>("biz-contract"), listSimple("company"), listCitizens()]);
  const people = citizens.map((c) => ({ id: c.id, name: fullName(c) }));
  const byCompany = new Map<string, BizContract[]>();
  for (const c of [...contracts].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) byCompany.set(c.company, [...(byCompany.get(c.company) ?? []), c]);
  const groups = [...byCompany.entries()].sort((a, b) => a[0].localeCompare(b[0], "fr"));
  return (
    <>
      <PageHeader
        title="Contrats d'entreprise"
        description="Les employés des entreprises de la ville et leur contrat. Chaque contrat se copie ou s'enregistre en PDF, avec le filigrane et le tampon de la DOJ Division."
        actions={
          <Modal title="Nouveau contrat de travail" subtitle="Le contrat est rédigé tout seul à partir de ces informations." width={640} trigger={<><FilePlus2 aria-hidden className="size-4" />Nouveau contrat</>}>
            <ActionForm action={createBizContract} submit="Rédiger le contrat" className="grid gap-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Select label="Entreprise du registre" name="companyId" allowEmpty placeholder="Aucune (écrire ci-contre)" options={companies.filter((c) => c.status !== "Fermée").map((c) => ({ value: c.id, label: c.name ?? "" }))} />
                <Input label="Ou nom de l'entreprise" name="company" placeholder="Si elle n'est pas au registre" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <CitizenCombo label="Représentant de l'entreprise" name="employerId" freeName="employer" required citizens={people} placeholder="Tapez le nom du représentant…" emptyText="Non recensé : le nom écrit sera gardé." />
                <CitizenCombo label="Employé" name="employeeId" freeName="employee" required citizens={people} placeholder="Tapez le nom de l'employé…" emptyText="Non recensé : le nom écrit sera gardé." />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Input label="Poste" name="position" required placeholder="Ex. Mécanicien" />
                <Select label="Type" name="kind" required options={CONTRACT_KINDS} defaultValue="CDI" />
                <Input label="Période d'essai" name="probation" placeholder="Ex. 7 jours" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Début" name="start" type="date" required />
                <Input label="Fin (sauf CDI)" name="end" type="date" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Salaire ($)" name="salary" type="number" min={0} required />
                <Select label="Versé" name="pay" options={PAY_RHYTHMS} defaultValue={PAY_RHYTHMS[0]} />
              </div>
              <Input label="Horaires" name="hours" placeholder="Ex. Du lundi au vendredi, de 18 h à 23 h" />
              <Textarea label="Clauses particulières" name="clauses" className="min-h-20" placeholder="Facultatif : véhicule de fonction, tenue, non-concurrence…" />
            </ActionForm>
          </Modal>
        }
      />
      {groups.length ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {groups.map(([company, rows]) => (
            <Panel key={company} title={company} action={<span className="text-[12.5px] text-text-3 tabular">{rows.filter((r) => r.status === "Actif").length} employé{rows.filter((r) => r.status === "Actif").length > 1 ? "s" : ""} actif{rows.filter((r) => r.status === "Actif").length > 1 ? "s" : ""}</span>}>
              <ul className="divide-y divide-line">
                {rows.map((c) => (
                  <li key={c.id}>
                    <Link href={`/police/division-doj/contrats/${c.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors duration-150 hover:bg-hover">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium">{c.employee}</span>
                        <span className="block truncate text-[12px] text-text-3">{c.position} · {c.kind} · <span className="tabular">{c.number}</span></span>
                      </span>
                      <Badge tone={tone(c.status)}>{c.status}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      ) : (
        <div className="card"><Empty>Aucun contrat. Rédigez le premier avec « Nouveau contrat ».</Empty></div>
      )}
    </>
  );
}

export default function BizContractsPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="review">
        <Contracts />
      </Gate>
    </Suspense>
  );
}
