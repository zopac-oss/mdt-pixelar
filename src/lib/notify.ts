/*
  Notifications dans le MDT : un message pour un agent, avec un lien.
  Affichées sous la cloche de la barre du haut.
*/
import "server-only";
import { listAccounts } from "./accounts";
import { list, newId, put, type Kind } from "./store";

export type Notice = { id: string; to: string; at: string; text: string; href?: string; readAt?: string };
const KIND: Kind = "notice";

export async function notify(to: string | undefined, text: string, href?: string) {
  if (!to) return;
  await put<Notice>(KIND, { id: newId(), to, at: new Date().toISOString(), text, href });
}

/** Agent désigné par « matricule | Prénom Nom » (sanctions, référent rookie) : on retrouve son identifiant. */
export async function notifyLabel(label: string | undefined, text: string, href?: string) {
  if (!label) return;
  const acc = (await listAccounts()).find((a) => `${a.matricule} | ${a.firstName} ${a.lastName}` === label.trim());
  await notify(acc?.username, text, href);
}

export async function myNotices(username: string) {
  return (await list<Notice>(KIND)).filter((n) => n.to === username).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30);
}

export async function markRead(username: string, id?: string) {
  const now = new Date().toISOString();
  for (const n of await list<Notice>(KIND)) if (n.to === username && !n.readAt && (!id || n.id === id)) await put<Notice>(KIND, { ...n, readAt: now });
}
