import { commands, isHighRank, type Me } from "@/lib/me";

/** Pôles de la Metropolitan Division. Le rôle « X Platoon » ouvre les salons du pôle. */
export const PLATOONS = [
  { slug: "b", role: "B Platoon", unit: "Tactical Response Team", mission: "Interventions tactiques et descentes de police.", ranks: ["Lieutenant TO", "Sergeant TO", "Tactical Operator", "Tactical Trainee"] },
  { slug: "c", role: "C Platoon", unit: "Criminal Investigations", mission: "Enquêtes, filatures et surveillance.", ranks: ["Lieutenant CI", "Detective III", "Detective II", "Detective I", "Investigator Trainee"] },
  { slug: "d", role: "D Platoon", unit: "Bomb Squad", mission: "Explosifs et neutralisation.", ranks: ["Lieutenant BS", "Sergeant BS", "Senior Bomb Technician", "Bomb Technician", "Bomb Technician Trainee"] },
  { slug: "k9", role: "K9 Platoon", unit: "Canine Operations", mission: "Détection canine : armes, stupéfiants, explosifs.", ranks: ["Lieutenant K9", "Sergeant K9", "Officer K9", "Officer Trainee K9"] },
  { slug: "h", role: "H Platoon", unit: "Executive Protection", mission: "Protection municipale et VIP.", ranks: ["Lieutenant PO", "Sergeant PO", "Officer III Protection Officer", "Officer I Protection Trainee"] },
] as const;
export type Platoon = (typeof PLATOONS)[number];
export const PLATOON_ROLES: string[] = PLATOONS.map((p) => p.role);

/** Salons de chaque pôle. */
export const POLE_ROOMS = [
  { id: "general", label: "Général", hint: "Échanges du pôle" },
  { id: "operations", label: "Opérations", hint: "Préparation et comptes rendus" },
  { id: "formation", label: "Formation", hint: "Entraînements et trainees" },
] as const;

/** Le pôle s'ouvre à ses membres (rôle), au commandement de la Metro et au Command Staff. */
export const inPlatoon = (me: Me | null, p: Platoon) => !!me && (me.roles.includes(p.role) || commands(me, "Metropolitan Division") || isHighRank(me));
export const platoonsFor = (me: Me | null) => PLATOONS.filter((p) => inPlatoon(me, p));
/** Canal d'un salon : « b:general ». */
export const roomOk = (me: Me | null, channel: string) => {
  const [slug, room] = channel.split(":");
  const p = PLATOONS.find((x) => x.slug === slug);
  return !!p && inPlatoon(me, p) && POLE_ROOMS.some((r) => r.id === room);
};
