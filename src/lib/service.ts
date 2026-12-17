/*
  Réglages du service, gardés dans le registre « service » :
  - « perms » : pages fermées à un grade (le menu les cache, le proxy les bloque) ;
  - « docs » : logo, tampon et filigrane des documents imprimés.
*/
import { get, peek } from "@/lib/store";
import { currentGrade, listAccounts } from "@/lib/accounts";

export type PagePerms = { id: "perms"; blocked: Record<string, string[]>; updatedAt?: string; updatedBy?: string };
export type ServiceDocs = { id: "docs"; logo?: string; stamp?: string; watermark?: string; updatedAt?: string; updatedBy?: string };
export const DOC_IMAGES = ["logo", "stamp", "watermark"] as const;
export type DocImage = (typeof DOC_IMAGES)[number];

/** Pages qu'on ne ferme jamais : on garderait sinon un agent (ou le commandement) dehors. */
export const LOCKED_PAGES = ["/police/dashboard", "/police/profil", "/police/gestion/permissions", "/police/acces-refuse"];

const g = globalThis as unknown as { __mdtPerms?: { at: number; blocked: Record<string, string[]> }; __mdtGrades?: { at: number; grades: Map<string, string> } };

/** Pages fermées par grade. Gardé 15 s en mémoire : le proxy le lit à chaque page. */
export async function blockedPages(): Promise<Record<string, string[]>> {
  if (g.__mdtPerms && Date.now() - g.__mdtPerms.at < 15000) return g.__mdtPerms.blocked;
  const blocked = (await peek<PagePerms>("service", "perms"))?.blocked ?? {};
  g.__mdtPerms = { at: Date.now(), blocked };
  return blocked;
}
export const forgetPerms = () => {
  g.__mdtPerms = undefined;
};

/** Grade à jour d'un agent (gardé 15 s) : une promotion compte sans attendre la reconnexion. */
export async function gradeOf(username: string, fallback?: string): Promise<string | undefined> {
  if (!g.__mdtGrades || Date.now() - g.__mdtGrades.at > 15000)
    g.__mdtGrades = { at: Date.now(), grades: new Map((await listAccounts()).map((a) => [a.username, currentGrade(a.grade)])) };
  return g.__mdtGrades.grades.get(username) ?? fallback;
}

export async function serviceDocs(): Promise<ServiceDocs> {
  return (await get<ServiceDocs>("service", "docs")) ?? { id: "docs" };
}
