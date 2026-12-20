/** Patrouilles : Lincoln (1 agent), Adam (2 agents), Tango (3 agents). L'indicatif suit les matricules : Adam 15-22. */
export const PATROLS = [
  { call: "Lincoln", size: 1 },
  { call: "Adam", size: 2 },
  { call: "Tango", size: 3 },
] as const;
export type PatrolCall = (typeof PATROLS)[number]["call"];
export type Patrol = {
  id: string;
  call: PatrolCall;
  agentIds: string[];
  at: string;
  /** Véhicule affecté à la patrouille (pour partir en poursuite), ex. « Crown Victoria · 12ABC345 ». */
  vehicle?: string;
};

export const callSign = (call: string, matricules: string[]) => `${call} ${matricules.join("-")}`;
