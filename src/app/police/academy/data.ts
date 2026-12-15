import "server-only";
import { get, list } from "@/lib/store";
import { DEFAULT_SETTINGS, type PaCandidate, type PaRookie, type PaSession, type PaSettings } from "./model";

export const listPaSessions = async () =>
  (await list<PaSession>("pa-session")).sort((a, b) => b.start.localeCompare(a.start));

export const getPaSession = (id: string) => get<PaSession>("pa-session", id);

export const listCandidates = async () =>
  (await list<PaCandidate>("pa-candidate")).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const getCandidate = (id: string) => get<PaCandidate>("pa-candidate", id);

export const paSettings = async (): Promise<PaSettings> => ({ ...DEFAULT_SETTINGS, ...(await get<PaSettings>("pa-settings", "main")) });

export const getRookieFile = async (username: string): Promise<PaRookie> =>
  (await get<PaRookie>("pa-rookie", username)) ?? { id: username, checks: {}, notes: [] };

export const listRookieFiles = () => list<PaRookie>("pa-rookie");
