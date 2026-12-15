import { fullName, formatDate, type Directory } from "@/lib/data";

/** Listes de choix du formulaire : citoyens et agents. */
export function options(dir: Directory) {
  return {
    citizens: dir.citizens.map((c) => ({ id: c.id, name: fullName(c), detail: formatDate(c.birthDate) })),
    agents: dir.agents.map((a) => ({ id: a.id, name: `${a.matricule} | ${fullName(a)}`, detail: `${a.grade} · ${a.service}` })),
  };
}
