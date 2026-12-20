/*
  Accueil de la Metropolitan Division : calendrier, bibliothèque des règlements, matériel (véhicules et tenues).
  `pole` : un Platoon, ou « all » pour toute la Metro.
*/
import type { PoleSlug } from "../poles/platoons";

export type Scope = PoleSlug | "all";

export const EVENT_KINDS = ["Réunion", "Entraînement", "Examen", "Mission programmée", "Convocation"] as const;
export const ANSWERS = ["Présent", "Absent", "Incertain"] as const;
export type Answer = (typeof ANSWERS)[number];

export type MetroEvent = {
  id: string;
  kind: (typeof EVENT_KINDS)[number];
  title: string;
  /** AAAA-MM-JJTHH:MM, heure de jeu saisie telle quelle. */
  start: string;
  /** Heure de fin (HH:MM). */
  end?: string;
  place?: string;
  pole: Scope;
  description?: string;
  /** Convocation : agents convoqués (vide : tout le pôle). */
  invitees: string[];
  responses: Record<string, { answer: Answer; at: string }>;
  createdAt: string;
  createdBy: string;
};

export const DOC_CATEGORIES = ["Règlement intérieur", "Procédure", "Note de service", "Fiche réflexe", "Autre"] as const;
export type MetroDoc = {
  id: string;
  title: string;
  category: (typeof DOC_CATEGORIES)[number];
  pole: Scope;
  html: string;
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
  updatedBy?: string;
};

/** Grades de la Metro (tous Platoons confondus), du plus haut au plus bas, pour le matériel de toute la division. */
export const METRO_RANKS = ["Captain II · Commanding Officer", "Captain I · Assistant Commanding Officer", "Lieutenant · Chef de pôle", "Sergeant · Encadrement", "Membre confirmé", "Trainee"] as const;

export const VEHICLE_CATEGORIES = ["Banalisé", "Tactique", "Blindé", "Moto", "Utilitaire", "Hélicoptère", "Bateau", "Autre"] as const;
export type MetroVehicle = {
  id: string;
  model: string;
  category: (typeof VEHICLE_CATEGORIES)[number];
  pole: Scope;
  /** Grade minimum : grade du Platoon, ou grade Metro (METRO_RANKS) pour « all ». */
  minRank: string;
  photo?: string;
  notes?: string;
  createdAt: string;
  createdBy: string;
};

export type MetroOutfit = {
  id: string;
  name: string;
  pole: Scope;
  /** Code de la tenue en jeu. */
  code: string;
  photo?: string;
  notes?: string;
  createdAt: string;
  createdBy: string;
};

/** Couleur d'un événement : celle du Platoon, sinon l'accent. */
export const ACCENT = "#5b9cff";
