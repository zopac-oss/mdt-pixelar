import type { Me } from "@/lib/me";

/** Les agents de la Police Academy valident les formations des autres agents. */
export const canGiveTrainings = (me: Me | null) => !!me && me.divisions.includes("Police Academy");
