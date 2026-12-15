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
  Camera,
  PackageOpen,
  Gavel,
  Building2,
  BookOpen,
  ClipboardList,
  Map,
  MapPin,
  Network,
  KeyRound,
  GraduationCap,
  ShieldCheck,
  FileWarning,
  FolderSearch,
  UsersRound,
  Pill,
  Megaphone,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Construite dans cette version. Les autres affichent « en construction ». */
  ready?: boolean;
};

export type NavGroup = { label: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    label: "Terrain",
    items: [
      { label: "Tableau de bord", href: "/police/dashboard", icon: LayoutDashboard, ready: true },
      { label: "Incidents actifs", href: "/police/incidents", icon: Siren, ready: true },
      { label: "Rapports d'arrestation", href: "/police/registry/arrest-reports", icon: FileText, ready: true },
      { label: "Citoyens", href: "/police/citizens", icon: Users, ready: true },
      { label: "Liaison EMS", href: "/police/liaison-ems", icon: HeartPulse, ready: true },
    ],
  },
  {
    label: "Registres",
    items: [
      { label: "Véhicules", href: "/police/registry/vehicles", icon: Car, ready: true },
      { label: "Armes", href: "/police/registry/weapons", icon: Crosshair, ready: true },
      { label: "Entreprises", href: "/police/registry/companies", icon: Building2, ready: true },
      { label: "Plaintes", href: "/police/registry/complaints", icon: MessageSquareWarning, ready: true },
      { label: "Dépositions", href: "/police/registry/depositions", icon: ScrollText, ready: true },
      { label: "Interrogatoires", href: "/police/registry/interrogations", icon: MessagesSquare, ready: true },
      { label: "Bracelets", href: "/police/registry/bracelets", icon: Watch, ready: true },
      { label: "Photos preuves", href: "/police/registry/evidence", icon: Camera, ready: true },
      { label: "Saisies", href: "/police/registry/seizures", icon: PackageOpen, ready: true },
      { label: "Mandats", href: "/police/registry/warrants", icon: Gavel, ready: true },
    ],
  },
  {
    label: "Ressources",
    items: [
      { label: "Code pénal", href: "/police/penal-code", icon: BookOpen, ready: true },
      { label: "Règlement intérieur", href: "/police/rules", icon: ClipboardList, ready: true },
      { label: "Plans opérationnels", href: "/police/plans", icon: Map, ready: true },
    ],
  },
  {
    label: "Unité",
    items: [
      { label: "Effectifs", href: "/police/organization", icon: Network, ready: true },
      { label: "Command Staff", href: "/police/comptes", icon: KeyRound, ready: true },
      { label: "Police Academy", href: "/police/academy", icon: GraduationCap, ready: true },
      { label: "Vérification procédure", href: "/police/procedure-verification", icon: ShieldCheck, ready: true },
      { label: "Rapports d'incident agents", href: "/police/agent-incidents", icon: FileWarning, ready: true },
      { label: "Mises à jour", href: "/police/updates", icon: Megaphone, ready: true },
    ],
  },
  {
    label: "Metro",
    items: [
      { label: "Dossiers", href: "/police/enquete/dossiers", icon: FolderSearch, ready: true },
      { label: "Groupuscules", href: "/police/enquete/groupuscules", icon: UsersRound, ready: true },
      { label: "Carte des groupuscules", href: "/police/enquete/positions", icon: MapPin, ready: true },
      { label: "Drogues", href: "/police/enquete/drogues", icon: Pill, ready: true },
      { label: "Carte de territoire", href: "/police/enquete/territoire", icon: Map, ready: true },
    ],
  },
];

export function findNavItem(pathname: string): NavItem | undefined {
  let best: NavItem | undefined;
  for (const g of NAV)
    for (const i of g.items)
      if (pathname === i.href || pathname.startsWith(i.href + "/"))
        if (!best || i.href.length > best.href.length) best = i;
  return best;
}
