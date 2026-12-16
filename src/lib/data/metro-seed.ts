/* Groupuscules et drogues de départ de la Metro, repris du recensement du serveur.
   Posés une seule fois, quand la base n'en contient encore aucun. */
import type { GroupRecord, MetroDrug } from "./types";

// nom | type | statut | aka | description | couleur
const GROUPS = `12 O'Clock|Gang|Démantelé|12 O'Clock||#ff0000
187 OTM|Gang|Démantelé|187 OTM||#ef4444
Angel Of Death MC|MC|Démantelé|AOD||#000000
BBK : Baby Brotherhood Kartel|Gang|Démantelé|BBK||#ef4444
BMS|Gang|Démantelé|BMS||#005716
Black Empire|Organisation|Démantelé|Black Empire||#000000
Black Hustlers|Autre|Démantelé|Black Hustlers||#000000
Blocc Demonz|Gang|Démantelé|BD||#492727
Bloco Milano|Gang|Démantelé|Bloco Milano||#ef4444
CMB : Comptown Block|Gang|Démantelé|CMB 68TH||#53008a
Cartel Comuna 13|Cartel|Démantelé|C13|Cartel de type Hispanique orienté mercenaire.|#000000
Cartel Santa Luna|Cartel|Actif|Cartel Santa Luna||#d4d4d4
Circus MC|MC|Démantelé|Circus MC||#3e0070
Compton NorthWood|Gang|Démantelé|NorthWood||#6e6e6e
Criminal Nation|Gang|Actif|Criminal Nation||#ef4444
Dynasty BlackWell|Organisation|Actif|BlackWell||#ffffff
ESB : East SIde Block|Gang|Actif|ESB||#c27100
El Imperio|Organisation|Démantelé|El Imperio||#1b4d00
French MOB|Gang|Démantelé|MOB||#ef4444
Grape Street Watts|Gang|Démantelé|Grapes||#5900b3
Green Viper MC|MC|Démantelé|Green Viper||#197500
GrimRiders MC|MC|Actif|GrimRiders MC||#ef4444
H'BLOCK|Gang|Démantelé|11 225 H'Block||#878787
HMV|Gang|Démantelé|HMV||#ef4444
Harlem Boy'z|Gang|Actif|Harlem Boy'z||#4265f0
Hells Legion MC|MC|Actif|Hells Legion MC||#470061
Hustler P Block|Gang|Actif|HPB||#ad9100
Ice Crows MC|MC|Démantelé|Ice Crows||#ffd500
Iron Vultures MC|MC|Démantelé|Iron Vultures||#ffc800
KYZ 67TH|Gang|Démantelé|KYZ 67TH||#ef4444
King Street Familly|Gang|Actif|KSF||#570080
La Mano De La Sombra|Organisation|Démantelé|La Mano De La Sombra||#000000
Le Pacte|Organisation|Actif|Le Pacte||#ffffff
Legion Oscura MC|MC|Démantelé|Legion Oscura||#ffffff
Les Hooligans|Gang|Démantelé|Hooligans||#ef4444
Los Azules Treces|Gang|Démantelé|A13||#3950fe
Los Ojos|Organisation|Démantelé|Los Ojos||#000000
Los Salvajes MC|MC|Démantelé|Los Salvajes MC||#ff772e
Lost MC|MC|Démantelé|Lost||#000000
MBS|Gang|Démantelé|MBS||#ffffff
MalvaBundos MC|MC|Démantelé|MalvaBundos MC||#116600
Monarque MC|MC|Démantelé|Monarque||#ff0000
Nomads|Gang|Démantelé|Nomads||#575757
Outkast|Gang|Démantelé|Outkast||#9d0101
R9|Gang|Actif|R9||#00588f
RPT : River Park Towers|Gang|Démantelé|||#ef4444
S Block|Gang|Actif|SB||#ef4444
S.O|Gang|Démantelé|S.O||#a3a3a3
SBD|Autre|Démantelé|||#297500
SMD|Gang|Démantelé|SMD||#f04296
SMK|Gang|Actif|SMK||#292929
SSK : South State Killer|Gang|Démantelé|South State Killer||#8a8500
Saint Savage|Gang|Actif|Saint Savage||#fe71f3
Salva 13|Gang|Démantelé|S13||#002766
Santa Sangre MC|MC|Actif|Santa Sangre MC||#4d0000
Segadores MC|MC|Démantelé|Segadores MC|QG Route 68 magasin de fringues|#ffffff
Southerners MC|MC|Démantelé|||#000000
Tiger Disciples|Gang|Démantelé|Tiger||#008bad
Universal Criminal Squad|Gang|Démantelé|UCS||#878787
WILDSIDE|Gang|Démantelé|Wildside||#e0a9fe
WSB : West Side Boys|Gang|Démantelé|WSB||#ef4444
YG'z|Gang|Actif|YG'z||#ef4444
Yokai|Organisation|Démantelé|Yokai||#ff9e9e
Zamora|Organisation|Démantelé|Zamora||#ffffff`;

const DRUGS = `Advanced Coke|Synthétique
Advanced Heroin|Opioïde
Advanced Weed|Cannabis
Basic Coke|Synthétique
Basic Héroin|Opioïde
Basic Weed|Cannabis
Capsule|Opioïde
Crack|Synthétique
Hash|Synthétique
Pure Coke|Synthétique
Pure Heroin|Opioïde
Pure Weed|Cannabis`;

const AT = "2026-01-01T00:00:00.000Z";
const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

/* Le « : » remplace la barre verticale du nom d'origine (séparateur de colonnes ci-dessus). */
export const SEED_GROUPS: GroupRecord[] = GROUPS.split("\n").map((line) => {
  const [name, type, status, aka, description, color] = line.split("|");
  return {
    id: `g-${slug(name)}`,
    name: name.replace(" : ", " | "),
    color,
    type: type as GroupRecord["type"],
    status: status as GroupRecord["status"],
    aka: aka || undefined,
    description: description || undefined,
    activity: "",
    members: [],
    drugs: [],
    createdAt: AT,
    createdBy: "",
  };
});

export const SEED_DRUGS: MetroDrug[] = DRUGS.split("\n").map((line) => {
  const [name, category] = line.split("|");
  return { id: `d-${slug(name)}`, name, category, createdAt: AT, createdBy: "" };
});
