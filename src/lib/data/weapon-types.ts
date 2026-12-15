/* Types d'armes proposés dans les rapports d'arrestation (catégorie : modèle). */
export const WEAPON_TYPES = [
  "Cat D : Berretta M9",
  "Cat D : FN Model 1903",
  "Cat D : H&K P7",
  "Cat D : H&K P7M10",
  "Cat E : Colt 1911",
  "Cat E : Desert Eagle",
  "Cat E : Double-Barrel Shotgun",
  "Cat E : Remington 870",
  "Cat E : Sawed-off Shotgun",
  "Cat F : AK-104",
  "Cat F : AK-74M",
  "Cat F : Colt M4 Carbine",
  "Cat F : H&K G36C-M",
  "Cat F : HK 416",
  "Cat F : IMI Mini Uzi",
  "Cat F : QBZ-95M",
  "Cat F : Sig sauer MPX",
  "Cat F : Skorpion Vz. 82",
  "Cat F : TEC-DC9 Mini",
  "PPA : Colt M45A1 .45 ACP",
  "PPA pro : Glock 19 (FDE)",
  "Police : Glock 19",
];

export const WEAPON_CATEGORIES = ["Cat D", "Cat E", "Cat F", "PPA", "PPA pro", "Police"];

/** « Cat D : Berretta M9 » → { category: "Cat D", model: "Berretta M9" } */
export function splitWeaponType(type: string) {
  const [category, ...rest] = type.split(" : ");
  return { category, model: rest.join(" : ") || type };
}

export type SeizedWeapon = { type: string; serial: string; used: boolean };
