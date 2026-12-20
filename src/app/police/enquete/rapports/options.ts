import "server-only";
import { formatDateTime, fullName, listCitizens, listFiles, listGroups, listIncidents, listVehicles, listWeapons, listAgents } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import type { Me } from "@/lib/me";
import { canOpenFile } from "../dossiers/model";
import { inPoleC, type MetroAccess } from "../access";
import { listDogs } from "./data";
import type { ReportOptions } from "./ReportForm";

/** Fiches du MDT proposées dans un rapport Metro. */
export async function reportOptions(me: Me, a: MetroAccess): Promise<ReportOptions> {
  const [citizens, vehicles, weapons, agents, incidents, files, groups, dogs] = await Promise.all([
    listCitizens(),
    listVehicles(),
    listWeapons(),
    listAgents(),
    listIncidents(),
    inPoleC(a) ? listFiles() : Promise.resolve([]),
    listGroups(),
    listDogs(),
  ]);
  const owner = new Map(citizens.map((c) => [c.id, fullName(c)]));
  return {
    citizens: citizens.map((c) => ({ id: c.id, title: fullName(c), sub: [c.birthDate, c.affiliation].filter(Boolean).join(" · ") || undefined })),
    vehicles: vehicles.map((v) => ({ id: v.id, title: v.plate, sub: [v.model, v.color, v.ownerId ? owner.get(v.ownerId) : undefined, v.status !== "En règle" ? v.status : undefined].filter(Boolean).join(" · ") })),
    weapons: weapons.map((w) => ({ id: w.id, title: w.serial, sub: [w.model, w.ownerId ? owner.get(w.ownerId) : undefined, w.status].filter(Boolean).join(" · ") })),
    agents: agents.filter((x) => x.status !== "Suspendu").map((x) => ({ id: x.id, title: `${x.matricule} | ${fullName(x)}`, sub: x.grade })),
    incidents: incidents.slice(0, 200).map((i) => ({ id: i.id, title: incidentTitle(i, groups), sub: `${formatDateTime(i.openedAt)}${i.closedAt ? "" : " · en cours"}` })),
    files: files.filter((f) => canOpenFile(me, f)).map((f) => ({ id: f.id, title: f.name, sub: f.status })),
    groups: groups.map((g) => ({ id: g.id, title: g.name, sub: g.type })),
    dogs: dogs.filter((d) => d.status !== "Retraité").map((d) => ({ id: d.id, title: d.name, sub: d.breed })),
  };
}
