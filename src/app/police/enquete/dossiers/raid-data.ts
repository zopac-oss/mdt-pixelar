import "server-only";
import { directory, fullName, isOnRecord, listGroups, listIncidents, listReports, listSimple, listStatements } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import type { MetroFile } from "@/lib/data/types";
import { fileGroup, filePhotos } from "./model";
import { parseCharges } from "./raid";

/** Ce que le dossier de descente reprend tout seul du dossier d'enquête. */
export async function raidAuto(file: MetroFile) {
  const [dir, groups, incidents, reports, statements, evidence] = await Promise.all([directory(), listGroups(), listIncidents(), listReports(), listStatements(), listSimple("evidence")]);
  const group = fileGroup(file, groups);
  const linked = file.incidentIds.map((id) => incidents.find((i) => i.id === id)).filter((i) => !!i);
  const people = file.members.map((m) => dir.citizen(m.citizenId)).filter((c) => !!c);
  return {
    dir,
    group,
    groups,
    incidents: linked.map((i) => ({ id: i.id, title: incidentTitle(i, groups), closed: !!i.closedAt })),
    vehicles: linked.flatMap((i) => (i.vehicles ?? []).map((v) => `${v.model} - ${v.plate}${v.ownerId ? ` (${dir.citizenName(v.ownerId)})` : ""}`)),
    people: people.map((c) => ({ id: c.id, name: fullName(c), photo: c.photo })),
    records: people.map((c) => ({
      id: c.id,
      name: fullName(c),
      count: reports.filter((r) => r.citizenIds.includes(c.id) && isOnRecord(r)).length,
    })),
    photos: filePhotos(file, group, evidence),
    documents: file.documents.map((d) => ({ id: d.id, title: d.title, category: d.category ?? "Document libre" })),
    statements: file.statementIds
      .map((id) => statements.find((s) => s.id === id))
      .filter((s) => !!s)
      .map((s) => ({ id: s.id, who: dir.citizenName(s.citizenId), date: s.date, summary: s.summary })),
    articles: parseCharges(file.raid?.fields.charges ?? ""),
  };
}
export type RaidAutoData = Awaited<ReturnType<typeof raidAuto>>;
