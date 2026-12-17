import { Suspense } from "react";
import type { Metadata } from "next";
import { formatDateTime, getCharge, listSimple } from "@/lib/data";
import { Gate } from "@/components/Gate";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { EntryForm, StatusSelect } from "../../registry/EntryForm";
import { FINANCE_CATEGORIES, FINANCE_TYPES, SIMPLE } from "../../registry/simple";
import { showWhen } from "@/lib/when";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Suivi financier" };
const STATUS = SIMPLE.finance.statuses;
const usd = (n: number) => `${n.toLocaleString("fr-FR")} $`;

async function Finances() {
  const [rows, tickets] = await Promise.all([listSimple("finance"), listSimple("ticket")]);
  const valid = rows.filter((r) => r.status === "Validé");
  const sum = (type: string) => valid.filter((r) => r.type === type).reduce((n, r) => n + Number(r.amount ?? 0), 0);
  const income = sum("Recette");
  const spent = sum("Dépense");
  const fines = tickets.filter((t) => t.status === "Payé").reduce((n, t) => n + (getCharge(t.charge ?? "")?.fine ?? 0), 0);
  const unpaid = tickets.filter((t) => t.status === "À payer").reduce((n, t) => n + (getCharge(t.charge ?? "")?.fine ?? 0), 0);
  const tiles = [
    { label: "Recettes", value: usd(income), hint: "Lignes validées" },
    { label: "Dépenses", value: usd(spent), hint: "Lignes validées" },
    { label: "Solde", value: usd(income - spent), hint: "Recettes moins dépenses", tone: income - spent < 0 ? "text-danger" : "" },
    { label: "Tickets routiers", value: usd(fines), hint: `${usd(unpaid)} encore à payer` },
  ];

  return (
    <>
      <PageHeader
        title="Suivi financier"
        description="Les recettes et dépenses du service. Seules les lignes validées comptent dans le solde."
        actions={
          <EntryForm
            kind="finance"
            button="Ajouter une ligne"
            title="Nouvelle recette ou dépense"
            citizens={[]}
            fields={[
              { name: "type", label: "Type", type: "select", required: true, options: FINANCE_TYPES },
              { name: "label", label: "Libellé", type: "text", required: true, placeholder: "Ex. Réparation de 3 véhicules" },
              { name: "amount", label: "Montant ($)", type: "number", required: true },
              { name: "category", label: "Catégorie", type: "select", required: true, options: FINANCE_CATEGORIES },
              { name: "date", label: "Date", type: "datetime-local", hint: "Laissez vide pour aujourd'hui." },
              { name: "note", label: "Note", type: "textarea" },
            ]}
          />
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="card p-4">
            <p className="text-[12.5px] text-text-2">{t.label}</p>
            <p className={cn("tabular mt-1 text-[22px] font-semibold", t.tone)}>{t.value}</p>
            <p className="mt-0.5 text-[12px] text-text-3">{t.hint}</p>
          </div>
        ))}
      </div>
      <DataTable
        searchPlaceholder="Libellé, catégorie ou agent"
        filters={STATUS}
        columns={[{ label: "Date" }, { label: "Libellé" }, { label: "Catégorie" }, { label: "Montant", align: "right" }, { label: "Par" }, { label: "Statut", align: "right" }]}
        rows={rows.map((r) => {
          const out = r.type === "Dépense";
          return {
            id: r.id,
            filter: r.status,
            search: `${r.label} ${r.category} ${r.createdBy}`,
            cells: [
              <span key="d" className="text-[12.5px] text-text-2">{r.date ? showWhen(r.date) : formatDateTime(r.createdAt)}</span>,
              <span key="l">
                <span className="font-medium">{r.label}</span>
                {r.note && <span className="block line-clamp-1 max-w-[280px] text-[12px] text-text-3">{r.note}</span>}
              </span>,
              <span key="c" className="text-[13px] text-text-2">{r.category}</span>,
              <span key="m" className={cn("tabular font-medium", out ? "text-danger" : "text-ok", r.status !== "Validé" && "opacity-60")}>
                {out ? "−" : "+"} {usd(Number(r.amount ?? 0))}
              </span>,
              <span key="b" className="text-[12.5px] text-text-3">{r.createdBy}</span>,
              <StatusSelect key="s" kind="finance" id={r.id} status={r.status} options={STATUS} />,
            ],
          };
        })}
        empty="Aucune recette ni dépense."
      />
    </>
  );
}

export default function FinancesPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">
        <Finances />
      </Gate>
    </Suspense>
  );
}
