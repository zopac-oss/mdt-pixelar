import type { Incident, Service } from "@/lib/data/types";

/** Service qui possède l'incident (les anciens incidents sont au LSPD). */
export const incidentService = (inc: Pick<Incident, "service">): Service => inc.service ?? "LSPD";
export const otherService = (s: Service): Service => (s === "BCSO" ? "LSPD" : "BCSO");

/** Un agent voit les incidents de son service, et ceux que l'autre service a partagés. */
export const canSeeIncident = (me: { service?: Service } | null | undefined, inc: Pick<Incident, "service" | "shared">) =>
  !!me && (incidentService(inc) === (me.service ?? "LSPD") || !!inc.shared);
