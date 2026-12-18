"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { get, newId, nextNumber, put } from "@/lib/store";
import { canReview, commands, isHighRank, nowIso, requireMe, text } from "@/lib/me";
import { logAction, trash } from "@/lib/audit";
import { fullName, type Citizen } from "@/lib/data";
import type { ActionState } from "@/components/ActionForm";
import type { SimpleEntry } from "@/app/police/registry/simple";
import { CONTRACT_KINDS, CONTRACT_STATES, PAY_RHYTHMS, type BizContract } from "./model";

const date = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");

/** Nouveau contrat d'entreprise (DOJ). */
export async function createBizContract(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireMe();
  if (!canReview(me) && !isHighRank(me)) return { error: "Réservé à la DOJ Division." };
  const companyId = text(form, "companyId");
  const registered = companyId ? await get<SimpleEntry>("company", companyId) : null;
  const company = registered?.name ?? text(form, "company");
  const kind = text(form, "kind") as BizContract["kind"];
  const salary = Number(text(form, "salary"));
  const start = date(text(form, "start"));
  const end = date(text(form, "end"));
  if (!company) return { error: "Choisissez ou écrivez l'entreprise." };
  const [employerCard, employeeCard] = await Promise.all(["employerId", "employeeId"].map((k) => (text(form, k) ? get<Citizen>("citizen", text(form, k)) : null)));
  const employer = employerCard ? fullName(employerCard) : text(form, "employer");
  const employee = employeeCard ? fullName(employeeCard) : text(form, "employee");
  if (!employer) return { error: "Indiquez le représentant de l'entreprise." };
  if (!employee) return { error: "Indiquez le nom de l'employé." };
  if (!text(form, "position")) return { error: "Indiquez le poste." };
  if (!CONTRACT_KINDS.includes(kind)) return { error: "Choisissez le type de contrat." };
  if (!start) return { error: "Indiquez la date de début." };
  if (kind !== "CDI" && !end) return { error: "Un contrat qui n'est pas un CDI a une date de fin." };
  if (end && end < start) return { error: "La fin est avant le début." };
  if (!Number.isFinite(salary) || salary < 0) return { error: "Le salaire est un nombre." };
  const year = nowIso().slice(0, 4);
  const c: BizContract = {
    id: newId(),
    number: `CE-${year}-${String(await nextNumber(`biz-contract-${year}`)).padStart(4, "0")}`,
    company: company.slice(0, 80),
    companyId: registered ? registered.id : undefined,
    sector: registered?.sector,
    employer: employer.slice(0, 80),
    employerCitizenId: employerCard?.id,
    employee: employee.slice(0, 80),
    employeeCitizenId: employeeCard?.id,
    position: text(form, "position").slice(0, 80),
    kind,
    start,
    end: kind === "CDI" ? undefined : end,
    salary: Math.round(salary),
    pay: PAY_RHYTHMS.includes(text(form, "pay")) ? text(form, "pay") : PAY_RHYTHMS[0],
    hours: text(form, "hours").slice(0, 300) || undefined,
    probation: text(form, "probation").slice(0, 40) || undefined,
    clauses: text(form, "clauses").slice(0, 3000) || undefined,
    status: "Actif",
    createdAt: nowIso(),
    createdBy: `${me.matricule} | ${me.firstName} ${me.lastName}`,
  };
  await put("biz-contract", c);
  await logAction("Contrat d'entreprise rédigé", `${c.number} · ${c.company} · ${c.employee}`);
  revalidatePath("/police/division-doj/contrats");
  redirect(`/police/division-doj/contrats/${c.id}`);
}

export async function setBizContractStatus(id: string, status: string) {
  const me = await requireMe();
  if (!canReview(me) && !isHighRank(me)) return;
  const c = await get<BizContract>("biz-contract", id);
  if (!c || !CONTRACT_STATES.includes(status as BizContract["status"])) return;
  await put("biz-contract", { ...c, status: status as BizContract["status"] });
  revalidatePath("/police/division-doj/contrats");
}

export async function deleteBizContract(id: string) {
  const me = await requireMe();
  // Seul le Commanding Officer de la DOJ Division supprime un contrat (pas le grade seul)
  if (!commands(me, "DOJ Division")) return;
  await trash("biz-contract", id, "Contrat d'entreprise supprimé", (d) => `${d.number} · ${d.company}`);
  revalidatePath("/police/division-doj/contrats");
  redirect("/police/division-doj/contrats");
}
