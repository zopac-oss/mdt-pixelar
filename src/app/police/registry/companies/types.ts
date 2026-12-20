/** Employé d'une entreprise du registre : un citoyen recensé, son poste et sa date d'embauche. */
export type CompanyEmployee = {
  id: string;
  companyId: string;
  citizenId: string;
  role?: string;
  /** Date d'embauche (AAAA-MM-JJ). */
  since?: string;
  note?: string;
  createdAt: string;
  createdBy: string;
};

export const COMPANY_PAGE = "/police/registry/companies";

/**
 * Contrat d'un employé fourni par une autre personne (photos ou liens), rangé dans le dossier de l'entreprise.
 * Les photos sont des JPEG réduits en data URL ; les liens s'affichent dans la page.
 */
export type CompanyContract = {
  id: string;
  companyId: string;
  /** Employé recensé, sinon son nom écrit à la main. */
  citizenId?: string;
  employee?: string;
  title: string;
  /** Qui a fourni le contrat (ex. « Gérant, par mail »). */
  providedBy?: string;
  images?: string[];
  links?: string[];
  note?: string;
  createdAt: string;
  createdBy: string;
};
export const MAX_CONTRACT_IMAGES = 6;

/** Ancien contrat rédigé dans la DOJ Division (page retirée) : gardé en lecture dans le dossier. */
export type BizContract = {
  id: string;
  number: string;
  company: string;
  companyId?: string;
  employee: string;
  employeeCitizenId?: string;
  position: string;
  kind: string;
  start: string;
  status: "Actif" | "Terminé" | "Rompu";
  createdAt: string;
};

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

type Contract = { id: string; company: string; companyId?: string; status: string; employeeCitizenId?: string; createdAt: string };

/**
 * Effectif d'une entreprise, sans doublon : les employés ajoutés au dossier, puis ceux d'un contrat DOJ actif,
 * puis les citoyens dont la fiche déclare l'entreprise comme emploi.
 */
export function staffOf<K extends Contract>(
  company: { id: string; name?: string },
  employees: CompanyEmployee[],
  contracts: K[],
  citizens: { id: string; job?: string }[],
) {
  const name = norm(company.name ?? "");
  const mine = employees.filter((e) => e.companyId === company.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const ownContracts = contracts
    .filter((k) => k.companyId === company.id || (!k.companyId && norm(k.company) === name))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const listed = new Set(mine.map((e) => e.citizenId));
  const byContract = ownContracts.filter((k) => k.status === "Actif" && k.employeeCitizenId && !listed.has(k.employeeCitizenId));
  byContract.forEach((k) => listed.add(k.employeeCitizenId!));
  const declared = name ? citizens.filter((x) => x.job && norm(x.job) === name && !listed.has(x.id)) : [];
  return { mine, byContract, declared, ownContracts, headcount: mine.length + byContract.length + declared.length };
}
