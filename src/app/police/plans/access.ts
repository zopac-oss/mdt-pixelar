import "server-only";
import { commands, inDivision, isHighRank, type Me } from "@/lib/me";
import type { OpPlan } from "./types";

/** La Metropolitan Division et les hauts gradés dessinent les plans ; tout le monde lit les plans publics. */
export const canCreatePlan = (me: Me) => inDivision(me, "Metropolitan Division") || isHighRank(me);
/** Un brouillon reste à son auteur. */
export const canSeePlan = (me: Me, p: OpPlan) => p.status === "Public" || p.createdBy === me.username;
/** L'auteur, et toute la Metro (et les hauts gradés) sur un plan public. */
export const canEditPlan = (me: Me, p: OpPlan) => p.createdBy === me.username || (p.status === "Public" && canCreatePlan(me));
/** L'auteur, le commandement de la Metro et les hauts gradés. */
export const canDeletePlan = (me: Me, p: OpPlan) => p.createdBy === me.username || commands(me, "Metropolitan Division") || isHighRank(me);
