/* Code pénal. Il sera modifiable depuis le MDT plus tard. */
import type { Charge } from "./types";

export const charges: Charge[] = [
  { code: "C-01", label: "Excès de vitesse", category: "Contravention", fine: 250, minutes: 0 },
  { code: "C-02", label: "Stationnement gênant", category: "Contravention", fine: 120, minutes: 0 },
  { code: "C-03", label: "Conduite sans permis", category: "Contravention", fine: 500, minutes: 0 },
  { code: "D-01", label: "Refus d'obtempérer", category: "Délit mineur", fine: 900, minutes: 15 },
  { code: "D-02", label: "Dissimulation du visage", category: "Délit mineur", fine: 500, minutes: 10 },
  { code: "D-03", label: "Outrage à agent", category: "Délit mineur", fine: 750, minutes: 10 },
  { code: "D-04", label: "Port d'arme sans permis", category: "Délit mineur", fine: 1200, minutes: 20 },
  { code: "D-05", label: "Possession de stupéfiants (usage)", category: "Délit mineur", fine: 600, minutes: 10 },
  { code: "M-01", label: "Braquage de supérette", category: "Délit majeur", fine: 3500, minutes: 60 },
  { code: "M-02", label: "Trafic de stupéfiants", category: "Délit majeur", fine: 4500, minutes: 80 },
  { code: "M-03", label: "Agression sur agent", category: "Délit majeur", fine: 3000, minutes: 60 },
  { code: "M-04", label: "Vol de véhicule", category: "Délit majeur", fine: 2500, minutes: 40 },
  { code: "M-05", label: "Possession d'arme de catégorie D", category: "Délit majeur", fine: 5000, minutes: 90 },
  { code: "X-01", label: "Braquage de banque", category: "Crime", fine: 8000, minutes: 150 },
  { code: "X-02", label: "Prise d'otage", category: "Crime", fine: 6000, minutes: 120 },
  { code: "X-03", label: "Tentative de meurtre", category: "Crime", fine: 10000, minutes: 200 },
];
