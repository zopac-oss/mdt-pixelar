/** Contrat de travail entre une entreprise de la ville et un employé, rédigé par le DOJ. */
export type BizContract = {
  id: string;
  number: string;
  company: string;
  /** Fiche du registre des entreprises, si elle existe. */
  companyId?: string;
  sector?: string;
  employer: string;
  /** Fiches citoyens, quand les personnes sont recensées. */
  employerCitizenId?: string;
  employee: string;
  employeeCitizenId?: string;
  position: string;
  kind: "CDI" | "CDD" | "Stage" | "Intérim";
  start: string;
  end?: string;
  salary: number;
  /** Rythme de paie : par semaine, par service… */
  pay: string;
  hours?: string;
  probation?: string;
  clauses?: string;
  status: "Actif" | "Terminé" | "Rompu";
  createdAt: string;
  createdBy: string;
};

export const CONTRACT_KINDS: BizContract["kind"][] = ["CDI", "CDD", "Stage", "Intérim"];
export const PAY_RHYTHMS = ["par semaine", "par service", "par jour", "par mois"];
export const CONTRACT_STATES: BizContract["status"][] = ["Actif", "Terminé", "Rompu"];

const day = (d?: string) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }) : "");
const money = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} $`;

/** Les articles du contrat : servent au document imprimé comme au texte à copier. */
export function contractArticles(c: BizContract): { title: string; text: string }[] {
  const arts = [
    { title: "Parties", text: `Le présent contrat est conclu entre l'entreprise ${c.company}${c.sector ? ` (secteur : ${c.sector})` : ""}, représentée par ${c.employer}, ci-après « l'employeur », et ${c.employee}, ci-après « l'employé ».` },
    { title: "Poste", text: `L'employé est engagé au poste de ${c.position}. Il exerce ses fonctions sous l'autorité de l'employeur et dans le respect des lois de l'État de San Andreas.` },
    { title: "Durée", text: c.kind === "CDI" ? `Contrat à durée indéterminée prenant effet le ${day(c.start)}.` : `Contrat ${c.kind === "CDD" ? "à durée déterminée" : c.kind === "Stage" ? "de stage" : "d'intérim"} du ${day(c.start)}${c.end ? ` au ${day(c.end)}` : ""}.` },
    { title: "Rémunération", text: `L'employé perçoit ${money(c.salary)} ${c.pay}. Toute prime ou avantage fait l'objet d'un accord écrit entre les parties.` },
  ];
  if (c.hours) arts.push({ title: "Horaires", text: c.hours });
  if (c.probation) arts.push({ title: "Période d'essai", text: `Une période d'essai de ${c.probation} s'applique. Pendant celle-ci, chaque partie peut rompre le contrat sans préavis.` });
  arts.push(
    { title: "Obligations", text: "L'employé s'engage à exécuter son travail avec sérieux et loyauté, à respecter le règlement de l'entreprise et la confidentialité de ses affaires. L'employeur s'engage à fournir les moyens nécessaires au travail et à verser la rémunération convenue." },
    { title: "Rupture", text: "Chaque partie peut mettre fin au contrat en respectant un préavis raisonnable, sauf faute grave. Tout litige est porté devant le Department of Justice de San Andreas." },
  );
  if (c.clauses) arts.push({ title: "Clauses particulières", text: c.clauses });
  return arts.map((a, i) => ({ title: `Article ${i + 1} : ${a.title}`, text: a.text }));
}

/** Version texte du contrat, à coller dans un document ou un message. */
export function contractPlainText(c: BizContract) {
  return [
    `CONTRAT DE TRAVAIL N° ${c.number}`,
    `${c.company} · ${c.kind}`,
    "",
    ...contractArticles(c).flatMap((a) => [a.title, a.text, ""]),
    `Fait à Los Santos, le ${day(c.createdAt.slice(0, 10))}.`,
    `L'employeur : ${c.employer}        L'employé : ${c.employee}`,
    "Visé par la DOJ Division.",
  ].join("\n");
}
