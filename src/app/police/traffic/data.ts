import "server-only";
import { list } from "@/lib/store";
import type { TdBoot, TdInfraction, TdReport, TdSeizure } from "./model";

const recent = <T extends { createdAt: string }>(rows: T[]) => rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const listTdReports = async () => recent(await list<TdReport>("td-report"));
export const listInfractions = async () => recent(await list<TdInfraction>("td-infraction"));
export const listBoots = async () => recent(await list<TdBoot>("td-boot"));
export const listSeizures = async () => recent(await list<TdSeizure>("td-seizure"));
