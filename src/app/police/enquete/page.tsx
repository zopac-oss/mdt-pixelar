import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Espace enquête" };

const TILES = [
  { href: "/police/enquete/bureau", label: "Bureau personnel", text: "Vos notes et espaces de travail personnels" },
  { href: "/police/enquete/dossiers-partages", label: "Dossiers partagés", text: "Dossiers partagés avec vous par votre équipe" },
  { href: "/police/enquete/membres", label: "Membres", text: "Annuaire des membres de l'unité d'enquête" },
  { href: "/police/enquete/dossiers", label: "Dossiers d'enquête", text: "Gérer les dossiers d'enquête en cours" },
  { href: "/police/enquete/groupuscules", label: "Groupuscules", text: "Répertoire des organisations criminelles" },
  { href: "/police/enquete/drogues", label: "Drogues", text: "Recensement des stupéfiants et trafiquants" },
  { href: "/police/enquete/interrogatoires", label: "Interrogatoires", text: "Consulter les interrogatoires réalisés" },
];

export default function InvestigationHome() {
  return (
    <>
      <header className="mb-5">
        <h1 className="text-[22px] font-semibold tracking-tight">Espace enquête</h1>
        <p className="mt-0.5 text-[13px] text-text-2">Plateforme dédiée aux enquêtes criminelles — LSPD Unité d&apos;Enquête</p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {TILES.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="block card p-5 transition-[border-color,background-color] duration-150 hover:border-line-strong hover:bg-raised/40">
              <p className="text-[15px] font-semibold">{t.label}</p>
              <p className="mt-0.5 text-[13px] text-text-2">{t.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
