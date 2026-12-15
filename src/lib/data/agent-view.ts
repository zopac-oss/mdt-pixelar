import { formatDate } from "./format";
import type { Agent } from "./types";
import type { Profile } from "@/components/ProfileView";

/** Prépare la fiche d'un agent pour ProfileView. */
export function agentProfile(a: Agent): Profile {
  const p = a.profile;
  const history = [...(p?.history ?? [])].reverse().map((h) => ({ date: formatDate(h.at), text: h.text }));
  return {
    name: `${a.firstName} ${a.lastName}`,
    matricule: a.matricule,
    grade: a.grade,
    service: a.service,
    status: a.status,
    roles: p?.roles ?? [],
    divisions: (p?.divisions ?? []).map((d) => ({ name: d, co: !!p?.commands.includes(d) })),
    trainings: p?.trainings ?? [],
    mentoring: p?.mentoring ?? [],
    photo: p?.photo,
    career: [...history, ...(a.since ? [{ date: formatDate(a.since), text: `Arrivée sur le MDT · ${a.service}` }] : [])],
  };
}
