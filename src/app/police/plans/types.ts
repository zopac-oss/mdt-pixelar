/*
  Plans opérationnels dessinés (registre « op-plan ») : une ou plusieurs diapositives,
  chacune avec une photo de fond (carte, vue aérienne…) et des éléments posés dessus.
  Les coordonnées sont dans un repère fixe de W × H, quelle que soit la taille de l'écran.
*/

export const W = 1600;
export const H = 900;

export type ItemType = "icon" | "text" | "rect" | "ellipse" | "line" | "arrow" | "pen";

export type PlanItem = {
  id: string;
  type: ItemType;
  /** Coin haut gauche (icône, texte, forme), point de départ (ligne, flèche) ou origine du tracé (crayon). */
  x: number;
  y: number;
  /** Taille (icône, texte, forme) ou écart jusqu'au point d'arrivée (ligne, flèche, peut être négatif). */
  w: number;
  h: number;
  /** Rotation en degrés (icône, texte, forme). */
  rot?: number;
  color: string;
  /** Épaisseur du trait. */
  stroke?: number;
  /** Icône : l'emoji affiché. */
  emoji?: string;
  /** Identification affichée sous l'élément (texte : son contenu). */
  label?: string;
  /** Texte : taille des lettres. */
  size?: number;
  /** Forme remplie en transparence (texte : fond sombre derrière). */
  fill?: boolean;
  /** Crayon : points x1, y1, x2, y2… relatifs à x, y. */
  points?: number[];
};

export type Slide = { id: string; name: string; bg?: string; items: PlanItem[] };

export type PlanStatus = "Brouillon" | "Public";

export type OpPlan = {
  id: string;
  title: string;
  status: PlanStatus;
  version: number;
  slides: Slide[];
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
};

/** Ce que la liste des plans reçoit (sans les images). */
export type PlanCard = Pick<OpPlan, "id" | "title" | "status" | "version" | "createdBy" | "updatedAt"> & { slides: number; author: string; mine: boolean };

export const LIMITS = { slides: 15, items: 300, title: 80, label: 120, points: 2000, bg: 1_500_000, total: 3_800_000 };

/** Éléments prêts à poser (panneau « Ajouter un élément »). */
export const PRESETS: { key: string; label: string; emoji?: string; type: ItemType; color: string; w: number; h: number; fill?: boolean }[] = [
  { key: "police", label: "Véhicule de police", emoji: "🚓", type: "icon", color: "#5b9cff", w: 90, h: 90 },
  { key: "suv", label: "SUV", emoji: "🚙", type: "icon", color: "#5b9cff", w: 90, h: 90 },
  { key: "vip", label: "Camion / VIP", emoji: "🚐", type: "icon", color: "#5b9cff", w: 90, h: 90 },
  { key: "van", label: "Fourgon", emoji: "🚚", type: "icon", color: "#5b9cff", w: 90, h: 90 },
  { key: "moto", label: "Moto", emoji: "🏍️", type: "icon", color: "#5b9cff", w: 80, h: 80 },
  { key: "heli", label: "Hélicoptère", emoji: "🚁", type: "icon", color: "#5b9cff", w: 90, h: 90 },
  { key: "agent", label: "Agent à pied", emoji: "👮", type: "icon", color: "#5b9cff", w: 70, h: 70 },
  { key: "suspect", label: "Suspect", emoji: "🦹", type: "icon", color: "#ff6b6b", w: 70, h: 70 },
  { key: "arrow", label: "Flèche", type: "arrow", color: "#f5b947", w: 220, h: 0 },
  { key: "text", label: "Zone de texte", type: "text", color: "#ffffff", w: 260, h: 60 },
  { key: "perimeter", label: "Périmètre de sécurité", type: "ellipse", color: "#ff6b6b", w: 300, h: 300, fill: true },
  { key: "checkpoint", label: "Point de contrôle", emoji: "📍", type: "icon", color: "#ff6b6b", w: 70, h: 70 },
];

/** Emojis proposés pour identifier n'importe quoi sur le plan. */
export const EMOJIS = [
  "🚓", "🚔", "🚨", "🚑", "🚒", "🚁", "🚤", "🚙", "🚗", "🏍️", "🚐", "🚚", "🛻", "🚛",
  "👮", "👮‍♀️", "🕵️", "🧑‍⚕️", "🧑‍🚒", "🦹", "🧍", "👥", "🐕", "🦺", "🛡️", "🔫", "💣", "🧨",
  "🎯", "🔭", "📡", "🎥", "🏦", "🏪", "🏠", "🏢", "🏭", "⛽", "🏥", "🚧", "🚫", "⚠️",
  "☠️", "🔥", "💥", "📍", "🚩", "🏁", "⭐", "❌", "✅", "❓", "🔒", "🔑", "💰", "💊",
  "📦", "🚪", "🪜", "🧱", "1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "🅰️", "🅱️", "🅿️",
];

/** Couleurs rapides de la barre d'outils. */
export const COLORS = ["#ff6b6b", "#f5b947", "#3ecf8e", "#5b9cff", "#ffffff", "#0b0f19"];
