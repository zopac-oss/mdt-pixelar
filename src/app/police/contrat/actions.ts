"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { logAction } from "@/lib/audit";
import { nowIso, requireMe } from "@/lib/me";
import { get, put } from "@/lib/store";
import { employer, type Contract } from "@/lib/contract";
import { forgetContracts } from "@/lib/service";

export type ContractState = { error?: string };

/** L'agent signe son contrat : sa signature et celle du Captain se posent toutes seules. */
export async function signContract(_: ContractState, form: FormData): Promise<ContractState> {
  const me = await requireMe();
  if (form.get("accept") !== "on") return { error: "Cochez la case pour accepter le contrat." };
  if (await get<Contract>("contract", me.username)) redirect("/police/dashboard");
  const captain = await employer();
  if (!captain) return { error: "Aucun Captain n'est enregistré : le contrat ne peut pas être signé." };
  await put<Contract>("contract", {
    id: me.username,
    agent: { username: me.username, name: `${me.firstName} ${me.lastName}`, matricule: me.matricule, grade: me.grade, font: me.signatureFont },
    captain,
    service: me.service ?? "LSPD",
    signedAt: nowIso(),
  });
  forgetContracts();
  await logAction("Contrat de travail signé", `${me.matricule} | ${me.firstName} ${me.lastName}`, { log: "log-account" });
  revalidatePath("/police/gestion/contrats");
  redirect("/police/dashboard");
}
