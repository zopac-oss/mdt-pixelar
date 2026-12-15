/*
  Données de démonstration pour les pages pas encore branchées à la base
  (Police Academy, Metro, EMS, ressources…). Inventées.
*/
import { agents, citizens } from "./seed";
import { groups } from "./more";

export * from "./more";
export { agents as demoAgents, citizens as demoCitizens };

export const demoAgent = (id: string) => agents.find((a) => a.id === id);
export const demoCitizen = (id: string) => citizens.find((c) => c.id === id);
export const demoGroup = (id: string) => groups.find((g) => g.id === id);

/* Mêmes noms que dans src/lib/data, pour les pages de démonstration. */
export { formatDate, formatDateTime, formatMoney } from "./format";
export const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`;
export const getAgent = demoAgent;
export const getCitizen = demoCitizen;
export const getGroup = demoGroup;
