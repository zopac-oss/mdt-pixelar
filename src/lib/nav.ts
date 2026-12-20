import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Siren,
  FileText,
  Users,
  HeartPulse,
  Car,
  Crosshair,
  MessageSquareWarning,
  ScrollText,
  MessagesSquare,
  Watch,
  PackageOpen,
  Gavel,
  FileSignature,
  Webhook,
  Building2,
  BookOpen,
  ClipboardList,
  Map,
  Network,
  KeyRound,
  ShieldCheck,
  FileWarning,
  FolderSearch,
  UsersRound,
  Pill,
  Megaphone,
  CalendarRange,
  MessageSquare,
  ListChecks,
  FolderOpen,
  Scale,
  Ban,
  Flag,
  Gauge,
  Shield, Search, Bomb, Dog, NotebookPen, CalendarClock, Receipt, Landmark, History, ChartColumn, Briefcase, Stamp, LockKeyhole, Printer, Wrench } from "lucide-react";

export type NavAccess = "doj" | "all" | "officer" | "academy" | "pa-lead" | "traffic" | "metro" | "review" | "spv" | "high" | "prosecutor" | "judge" | "lawyer" | "pole-b" | "pole-c" | "pole-d" | "pole-k9" | "pole-h";
export type NavBadge = "incidents" | "review" | "candidates";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Construite dans cette version. Les autres affichent « en construction ». */
  ready?: boolean;
  /** Réservé à une partie des agents (sinon : celui du groupe). */
  access?: NavAccess;
  badge?: NavBadge;
};

export type NavGroup = { key: string; label: string; access: NavAccess; items: NavItem[] };

/** Page d'accueil : hors des catégories, toujours en haut du menu. */
export const HOME: NavItem = { label: "Tableau de bord", href: "/police/dashboard", icon: LayoutDashboard, ready: true };

export const NAV: NavGroup[] = [
  {
    key: "procedures",
    label: "Procédures",
    access: "all",
    items: [
      { label: "Incidents actifs", href: "/police/incidents", icon: Siren, ready: true },
      { label: "Rapports d'arrestation", href: "/police/registry/arrest-reports", icon: FileText, ready: true },
      { label: "Plaintes", href: "/police/registry/complaints", icon: MessageSquareWarning, ready: true },
      { label: "Dépositions", href: "/police/registry/depositions", icon: ScrollText, ready: true },
      { label: "Interrogatoires", href: "/police/registry/interrogations", icon: MessagesSquare, ready: true },
      { label: "Convocations", href: "/police/registry/convocations", icon: CalendarClock, ready: true },
      { label: "Tickets routiers", href: "/police/registry/tickets", icon: Receipt, ready: true },
      { label: "Saisies & preuves", href: "/police/registry/seizures", icon: PackageOpen, ready: true },
      { label: "Liaison EMS", href: "/police/liaison-ems", icon: HeartPulse, ready: true },
    ],
  },
  {
    key: "registres",
    label: "Registres",
    access: "all",
    items: [
      { label: "Citoyens", href: "/police/citizens", icon: Users, ready: true },
      { label: "Véhicules", href: "/police/registry/vehicles", icon: Car, ready: true },
      { label: "Armes", href: "/police/registry/weapons", icon: Crosshair, ready: true },
      { label: "Entreprises", href: "/police/registry/companies", icon: Building2, ready: true },
      { label: "Mandats", href: "/police/justice/mandats", icon: Stamp, ready: true },
      { label: "Bracelets", href: "/police/registry/bracelets", icon: Watch, ready: true },
      { label: "Prison fédérale", href: "/police/registry/prison", icon: Landmark, ready: true },
      { label: "Registre des incidents", href: "/police/registry/incidents", icon: History, ready: true },
    ],
  },
  {
    key: "ressources",
    label: "Ressources",
    access: "all",
    items: [
      { label: "Code pénal", href: "/police/penal-code", icon: BookOpen, ready: true },
      { label: "Règlement intérieur", href: "/police/rules", icon: ClipboardList, ready: true },
      { label: "Plans opérationnels", href: "/police/plans", icon: Map, ready: true },
      { label: "Effectifs", href: "/police/organization", icon: Network, ready: true },
      { label: "Ressources PA", href: "/police/academy/ressources", icon: FolderOpen, ready: true },
    ],
  },
  {
    key: "justice",
    label: "Justice",
    access: "all",
    items: [
      { label: "Procureur", href: "/police/justice/procureur", icon: Briefcase, ready: true, access: "prosecutor" },
      { label: "Juge", href: "/police/justice/juge", icon: Gavel, ready: true, access: "judge" },
      { label: "Avocat", href: "/police/justice/avocat", icon: Scale, ready: true, access: "lawyer" },
      { label: "Tchat DOJ Division", href: "/police/justice/tchat", icon: MessagesSquare, ready: true, access: "doj" },
    ],
  },
  {
    key: "division-doj",
    label: "DOJ Division",
    access: "review",
    items: [
      { label: "Accueil", href: "/police/division-doj", icon: Landmark, ready: true },
      { label: "Vérification procédure", href: "/police/procedure-verification", icon: ShieldCheck, ready: true, badge: "review" },
      { label: "Contrats d'entreprise", href: "/police/division-doj/contrats", icon: FileSignature, ready: true },
    ],
  },
  {
    key: "academy",
    label: "Police Academy",
    access: "academy",
    items: [
      { label: "Sessions", href: "/police/academy", icon: CalendarRange, ready: true },
      { label: "Suivi rookie", href: "/police/academy/rookies", icon: ListChecks, ready: true, access: "officer" },
      { label: "Banque à questions", href: "/police/academy/questions", icon: MessageSquare, ready: true },
      { label: "Template critères", href: "/police/academy/criteres", icon: ListChecks, ready: true },
    ],
  },
  {
    key: "traffic",
    label: "Traffic Division",
    access: "traffic",
    items: [
      { label: "Accueil", href: "/police/traffic", icon: Gauge, ready: true },
      { label: "Signaler un véhicule", href: "/police/traffic/signalement", icon: Flag, ready: true },
      { label: "Sabots", href: "/police/traffic/sabots", icon: Ban, ready: true },
    ],
  },
  {
    key: "metro",
    label: "Metropolitan Division",
    access: "metro",
    items: [
      { label: "Accueil", href: "/police/enquete", icon: LayoutDashboard, ready: true },
      { label: "Bureau personnel", href: "/police/enquete/bureau", icon: NotebookPen, ready: true },
      { label: "Rapports", href: "/police/enquete/rapports", icon: FileText, ready: true },
      { label: "Membres", href: "/police/enquete/membres", icon: Users, ready: true },
      { label: "B Platoon · TRT", href: "/police/enquete/poles/b", icon: Shield, ready: true, access: "pole-b" },
      { label: "C Platoon · Enquêtes", href: "/police/enquete/poles/c", icon: Search, ready: true, access: "pole-c" },
      { label: "Dossiers d'enquête", href: "/police/enquete/dossiers", icon: FolderSearch, ready: true, access: "pole-c" },
      { label: "Groupuscules", href: "/police/enquete/groupuscules", icon: UsersRound, ready: true, access: "pole-c" },
      { label: "Drogues", href: "/police/enquete/drogues", icon: Pill, ready: true, access: "pole-c" },
      { label: "Carte de territoire", href: "/police/enquete/positions", icon: Map, ready: true, access: "pole-c" },
      { label: "Interrogatoires", href: "/police/enquete/interrogatoires", icon: MessagesSquare, ready: true, access: "pole-c" },
      { label: "D Platoon · Bomb Squad", href: "/police/enquete/poles/d", icon: Bomb, ready: true, access: "pole-d" },
      { label: "K9 Platoon", href: "/police/enquete/poles/k9", icon: Dog, ready: true, access: "pole-k9" },
      { label: "H Platoon · Protection", href: "/police/enquete/poles/h", icon: ShieldCheck, ready: true, access: "pole-h" },
    ],
  },
  {
    key: "supervision",
    label: "Supervision (SPV)",
    access: "spv",
    items: [
      { label: "Rapports d'incident agents", href: "/police/agent-incidents", icon: FileWarning, ready: true },
      { label: "Statistiques", href: "/police/statistiques", icon: ChartColumn, ready: true },
    ],
  },
  {
    key: "command-staff",
    label: "Command Staff (CS)",
    access: "all",
    items: [
      { label: "Gestion des agents", href: "/police/comptes", icon: KeyRound, ready: true, access: "high" },
      { label: "Contrats de travail", href: "/police/gestion/contrats", icon: FileSignature, ready: true, access: "high" },
      { label: "Convocations et sanctions", href: "/police/sanctions", icon: Scale, ready: true, access: "high" },
      { label: "Journal des actions", href: "/police/journal", icon: History, ready: true, access: "high" },
      { label: "Permissions", href: "/police/gestion/permissions", icon: LockKeyhole, ready: true, access: "high" },
      { label: "Documents imprimés", href: "/police/gestion/documents", icon: Printer, ready: true, access: "high" },
      { label: "Webhooks Discord", href: "/police/gestion/webhooks", icon: Webhook, ready: true, access: "high" },
      { label: "Maintenance", href: "/police/gestion/maintenance", icon: Wrench, ready: true, access: "high" },
    ],
  },
];

/** Pages hors menu (ouvertes depuis le bas de la barre latérale). */
export const EXTRA: NavItem[] = [
  { label: "Mises à jour", href: "/police/updates", icon: Megaphone, ready: true },
];

/** Pages regroupées sous un même lien du menu (onglets d'une même page). */
const SAME: Record<string, string[]> = { "/police/registry/seizures": ["/police/registry/evidence"], "/police/justice/mandats": ["/police/registry/warrants"] };
const under = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + "/");
export const isActive = (pathname: string, href: string) => under(pathname, href) || (SAME[href] ?? []).some((h) => under(pathname, h));

export function findNavItem(pathname: string): NavItem | undefined {
  let best: NavItem | undefined;
  for (const i of [HOME, ...NAV.flatMap((g) => g.items), ...EXTRA])
    if (isActive(pathname, i.href) && (!best || i.href.length > best.href.length)) best = i;
  return best;
}
