import "server-only";
import { redirect } from "next/navigation";
import { getSession, type Session } from "./auth";
import { canManageAccounts, currentGrade } from "./accounts";

/** Agent connecté ; renvoie à la connexion sinon. */
export async function requireMe(): Promise<Session> {
  const me = await getSession();
  if (!me) redirect("/connexion");
  return me;
}

/** Lieutenant et plus : peut supprimer, valider, gérer. */
export const isHighRank = (me: Session | null) => canManageAccounts(me?.grade);

export const nowIso = () => new Date().toISOString();

export const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** Sergeant I et plus : peut valider ou refuser les rapports. */
const REVIEW_GRADES = ["Sergeant I", "Sergeant II", "Lieutenant", "Captain", "Sheriff adjoint", "Sheriff"];
export const canReview = (me: Session | null) => !!me && REVIEW_GRADES.includes(currentGrade(me.grade));
