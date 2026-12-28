/*
  Logs Discord : chaque action du MDT part dans le salon de sa catégorie.
  « Tous les logs » reçoit tout, « Suppressions et restaurations » reçoit en plus ce qui est supprimé ou restauré partout.
  L'envoi est dans webhooks.ts (sendLog), l'appel depuis une action dans discord-log.ts (discordLog).
*/

const LOG_FIELDS = ["Fiche", "Détails", "Par"] as const;
type LogSample = { action: string; target: string; details?: string; path: string };
const log = <I extends string>(id: I, label: string, hint: string, sample: LogSample) => ({ id, label, hint, fields: LOG_FIELDS, title: "{titre}", sample });

export const LOGS = [
  log("log-all", "Tous les logs", "Un seul salon qui reçoit tous les logs ci-dessous.", { action: "Citoyen recensé", target: "John Doe", path: "/police/citizens" }),
  log("log-delete", "Suppressions et restaurations", "Tout ce qui est supprimé ou restauré, dans n'importe quelle page.", { action: "Dossier citoyen supprimé", target: "John Doe", path: "/police/journal" }),
  log("log-auth", "Connexions", "Connexions, déconnexions, mots de passe choisis et mots de passe refusés.", { action: "Connexion", target: "118 | Tom Becker", details: "Officer III · LSPD", path: "/police/comptes" }),
  log("log-account", "Comptes et agents", "Comptes créés ou supprimés, grades, rôles, divisions, formations, contrats signés, profils.", { action: "Agent modifié", target: "118 | Tom Becker : Grade : Officer III → Sergeant I", path: "/police/comptes" }),
  log("log-admin", "Réglages du MDT", "Permissions, maintenance, webhooks et images des documents.", { action: "Permissions modifiées", target: "Officer III : 4 réglages", path: "/police/gestion/permissions" }),
  log("log-supervision", "Supervision", "Sanctions, incidents et rapports d'incident agents, cérémonies, templates de RA, notes internes (sans leur texte).", { action: "Cérémonie clôturée", target: "Cérémonie de décembre", path: "/police/ceremonies" }),
  log("log-citizen", "Citoyens", "Recensements, fiches modifiées, photos, empreintes, cellules, hôpital et casiers envoyés.", { action: "Fiche citoyen modifiée", target: "John Doe", details: "Téléphone : 555-123456 → 555-654321", path: "/police/citizens" }),
  log("log-report", "Rapports d'arrestation", "Chaque étape : brouillon, soumis, validé, refusé, jugé, clôturé, photos.", { action: "Rapport d'arrestation soumis", target: "RA-2026-0042 · Braquage de la Fleeca", path: "/police/registry/arrest-reports" }),
  log("log-incident", "Incidents actifs", "Ouverture, informations, personnes, patrouilles, leads, revendications, photos, clôture.", { action: "Incident : revendication acceptée", target: "26/12/2026 - Prise d'otage", details: "Un hélicoptère", path: "/police/incidents" }),
  log("log-statement", "Plaintes, dépositions et interrogatoires", "Déclarations enregistrées ou modifiées.", { action: "Plainte enregistrée", target: "John Doe", details: "Vol de véhicule devant son domicile.", path: "/police/registry/complaints" }),
  log("log-procedure", "Convocations, contraventions, prison et bracelets", "Ajouts, changements de statut et pointages.", { action: "Bracelet : pointage", target: "John Doe", path: "/police/registry/bracelets" }),
  log("log-property", "Véhicules, armes, saisies et preuves", "Registres des véhicules et des armes, photos preuves, objets saisis.", { action: "Véhicule modifié", target: "12ABC345 · Sultan", details: "Statut : En règle → Volé", path: "/police/registry/vehicles" }),
  log("log-company", "Entreprises", "Dossiers d'entreprise, employés, véhicules de flotte, contrats.", { action: "Employé ajouté à une entreprise", target: "Burger Shot", details: "John Doe · Cuisinier", path: "/police/registry/companies" }),
  log("log-justice", "DOJ Division et mandats", "Demandes de mandat, décisions du parquet et du juge, jugements, audiences.", { action: "Mandat accordé par le juge", target: "MA-004 · Mandat d'arrêt", details: "John Doe", path: "/police/justice/mandats" }),
  log("log-ems", "Liaison EMS", "Messages envoyés aux EMS et leur statut.", { action: "Message EMS envoyé", target: "Blessé par balle à Vinewood", path: "/police/liaison-ems" }),
  log("log-traffic", "Traffic Division", "Signalements, infractions, sabots, saisies et sorties de fourrière.", { action: "Véhicule saisi", target: "12ABC345 · Sultan", details: "Conduite dangereuse", path: "/police/traffic" }),
  log("log-academy", "Police Academy", "Sessions, candidats, notations, suivi rookie, formations, ressources.", { action: "Candidat : Admis", target: "John Doe", details: "Très bon oral", path: "/police/academy" }),
  log("log-metro", "Metropolitan Division", "Rapports des Platoons, calendrier, bibliothèque, matériel, chiens K9, effectif, commandement.", { action: "Rapport Metro soumis", target: "MD-D-0012 · Intervention à Paleto", path: "/police/enquete/rapports" }),
  log("log-investigation", "Dossiers d'enquête et groupuscules", "Dossiers, groupuscules, zones et drogues. Le nom d'un dossier confidentiel ne part que si un agent l'envoie avec le bouton du document.", { action: "Dossier d'enquête : membre ajouté", target: "Opération Nightfall", details: "John Doe", path: "/police/enquete/dossiers" }),
  log("log-view", "Consultations Metro", "Qui ouvre un dossier d'enquête, un rapport ou un règlement de la Metro.", { action: "Consultation : Rapport", target: "MD-D-0012 · Intervention à Paleto", path: "/police/enquete/rapports" }),
  log("log-plan", "Plans opérationnels", "Plans créés, modifiés, publiés ou supprimés.", { action: "Plan opérationnel publié", target: "Descente à Grove Street", path: "/police/plans" }),
  log("log-chat", "Tchats DOJ et Metro", "Qui écrit et dans quel salon (sans le texte), et les messages supprimés.", { action: "Message envoyé", target: "Tchat DOJ Division · Parquet", path: "/police/justice/tchat" }),
] as const;

export type LogId = (typeof LOGS)[number]["id"];
export const isLog = (id: string): id is LogId => LOGS.some((l) => l.id === id);
