/*
  Contrat de travail : signé par l'agent à sa première connexion, au nom du Captain.
  Rangé dans le registre « contract », une fiche par agent (id = identifiant de connexion).
*/
import { listAccounts, type AccountRow } from "@/lib/accounts";
import { get } from "@/lib/store";
import type { AgentProfile } from "@/lib/unit";

export type Person = { username: string; name: string; matricule: string; grade: string; font?: string };
export type Contract = { id: string; agent: Person; captain: Person; service: string; signedAt: string };

/** Le Captain qui signe les contrats : le matricule 15, sinon le premier Captain. */
export async function employer(): Promise<Person | null> {
  const captains = (await listAccounts()).filter((a) => a.grade === "Captain");
  const c = captains.find((a) => a.matricule === "15") ?? captains[0];
  return c ? person(c) : null;
}

export async function person(a: AccountRow): Promise<Person> {
  const p = await get<AgentProfile>("agent", a.username);
  return { username: a.username, name: `${a.firstName} ${a.lastName}`, matricule: a.matricule, grade: a.grade, font: p?.signatureFont };
}

/** Articles du contrat (le grade et la date sont ajoutés à l'affichage). */
export const ARTICLES: { title: string; text: string }[] = [
  { title: "Engagement", text: "L'agent est engagé au sein du Los Santos Police Department au grade indiqué ci-dessus. Son ancienneté court à partir de la date de signature." },
  { title: "Missions", text: "L'agent assure la sécurité des citoyens de Los Santos, fait respecter la loi et le code pénal de San Andreas, et rédige les rapports liés à ses interventions dans le MDT." },
  { title: "Règlement et hiérarchie", text: "L'agent respecte le règlement intérieur, les procédures en vigueur et la chaîne de commandement. Les ordres d'un supérieur s'exécutent, sauf s'ils sont contraires à la loi." },
  { title: "Confidentialité", text: "Les informations du MDT (dossiers, rapports, enquêtes, registres) sont strictement confidentielles. Elles ne se partagent qu'avec les personnes habilitées, dans le cadre du service." },
  { title: "Comportement", text: "L'agent garde une tenue et un comportement exemplaires, en service comme en dehors. Tout abus d'autorité, toute corruption ou toute utilisation personnelle des moyens du service est interdite." },
  { title: "Sanctions", text: "Un manquement peut entraîner un avertissement, une rétrogradation, une mise à pied ou un renvoi, décidés par le commandement et notés au dossier de l'agent." },
  { title: "Fin du contrat", text: "Le contrat prend fin par démission de l'agent, ou par renvoi décidé par le commandement. L'accès au MDT est alors retiré." },
];
