import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Guide du MDT" };

type Part = { id: string; title: string; steps: React.ReactNode[] };

const PARTS: Part[] = [
  {
    id: "connexion",
    title: "Se connecter",
    steps: [
      "Votre identifiant vous est donné par un gradé ou la Police Academy.",
      "À la première connexion, vous choisissez votre mot de passe. Mot de passe oublié : demandez à un gradé de le réinitialiser, vous en choisirez un nouveau.",
      <>Votre photo, votre signature et sa police se règlent dans <Link href="/police/profil" className="text-accent-ink hover:underline">votre profil</Link> (clic sur votre nom en haut à droite).</>,
    ],
  },
  {
    id: "recherche",
    title: "Trouver une personne, une plaque, un rapport",
    steps: [
      "La barre de recherche en haut cherche partout : citoyens, plaques, armes, rapports. Raccourci : Ctrl + K.",
      "Un clic sur un résultat ouvre la fiche.",
    ],
  },
  {
    id: "incident",
    title: "Incident actif",
    steps: [
      <>Ouvrez l&apos;incident depuis <Link href="/police/incidents" className="text-accent-ink hover:underline">Incidents actifs</Link>. Les collègues arrivés sur place cliquent sur « Je suis sur place ».</>,
      "Ajoutez les individus, les véhicules, les gangs et les informations. Cochez « Information importante » pour la mettre dans le bloc du haut.",
      "Photos : clic, glisser-déposer ou Ctrl + V dans le bloc Photos.",
      "La page se met à jour toute seule : vous voyez ce que les collègues ajoutent sans recharger.",
    ],
  },
  {
    id: "ra",
    title: "Rapport d'arrestation (RA)",
    steps: [
      "Depuis l'incident : « Rédiger le RA », ou « Rédiger son RA » sur une personne. Le titre, les agents, la personne et le lieu sont pré-remplis.",
      "Remplissez les onglets dans l'ordre : Agents et individus, Photos, Rapport et chefs, Objets saisis, Peine et DOJ. La peine se calcule toute seule.",
      "Photos : dans l'onglet Photos, ou le bouton « Photo » sur chaque arme et objet saisi.",
      "Le formulaire se garde tout seul pendant que vous écrivez. Si la tablette se ferme, rouvrez le même formulaire et cliquez sur « Reprendre le brouillon ».",
      "Les fautes se corrigent en écrivant. Les mots douteux s'affichent sous le champ : cliquez sur la bonne proposition.",
      "« Enregistrer le brouillon » pour finir plus tard, « Soumettre le rapport » quand c'est prêt. La Vérification procédure valide ou refuse ; vous êtes prévenu par la cloche en haut.",
    ],
  },
  {
    id: "registres",
    title: "Citoyens et registres",
    steps: [
      "Citoyens : recensez la personne, puis ajoutez photo (Ctrl + V), véhicules, armes, mandats et bracelets depuis sa fiche.",
      "Registres : amendes, prison, convocations, preuves… Chaque ligne garde l'auteur et la date.",
      "Casier judiciaire : bouton « Imprimer le casier judiciaire » sur la fiche du citoyen, au format LSPD.",
    ],
  },
  {
    id: "rookie",
    title: "Suivi rookie",
    steps: [
      <>Tous les Officers peuvent valider les critères d&apos;un rookie et laisser un retour dans <Link href="/police/academy/rookies" className="text-accent-ink hover:underline">Suivi rookie</Link>.</>,
      "Quand tous les critères sont validés, le Commanding Officer de la Police Academy ou un Lieutenant et plus le passe Officer I.",
    ],
  },
  {
    id: "cloche",
    title: "Notifications",
    steps: [
      "La cloche en haut à droite vous prévient : rapport validé ou refusé, convocation ou sanction, référent d'un rookie, lead d'un incident.",
      "Un clic sur la notification ouvre la fiche concernée.",
    ],
  },
];

export default function GuidePage() {
  return (
    <>
      <PageHeader title="Guide du MDT" description="L'essentiel pour bien démarrer, en quelques minutes." />
      <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Sommaire du guide" className="card h-fit p-2 lg:sticky lg:top-[calc(var(--topbar-h)+12px)]">
          {PARTS.map((p) => (
            <a key={p.id} href={`#${p.id}`} className="block rounded-md px-3 py-2 text-[13.5px] text-text-2 hover:bg-hover hover:text-text">
              {p.title}
            </a>
          ))}
        </nav>
        <div className="space-y-4">
          {PARTS.map((p) => (
            <section key={p.id} id={p.id} className="card scroll-mt-24 p-5">
              <h2 className="text-[15px] font-semibold">{p.title}</h2>
              <ol className="mt-3 space-y-2">
                {p.steps.map((s, i) => (
                  <li key={i} className="flex gap-3 text-[13.5px] leading-relaxed text-text-2">
                    <span className="tabular grid size-5 shrink-0 place-items-center rounded-full bg-raised text-[11px] font-semibold text-text">{i + 1}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
