import type { Metadata } from "next";
import Link from "next/link";
import { FolderOpen, MessageSquare, Search, Share2, TriangleAlert, User, Users } from "lucide-react";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Espace enquête" };

const TILES = [
  { href: "/police/enquete/bureau", label: "Bureau personnel", text: "Vos notes et espaces de travail personnels", icon: User, tone: "text-accent bg-accent-soft" },
  { href: "/police/enquete/dossiers-partages", label: "Dossiers partagés", text: "Dossiers partagés avec vous par votre équipe", icon: Share2, tone: "text-[#ff7eb6] bg-[rgba(255,126,182,0.12)]" },
  { href: "/police/enquete/membres", label: "Membres", text: "Annuaire des membres de l'unité d'enquête", icon: Users, tone: "text-ok bg-ok-soft" },
  { href: "/police/enquete/dossiers", label: "Dossiers d'enquête", text: "Gérer les dossiers d'enquête en cours", icon: FolderOpen, tone: "text-warn bg-warn-soft" },
  { href: "/police/enquete/groupuscules", label: "Groupuscules", text: "Répertoire des organisations criminelles", icon: TriangleAlert, tone: "text-danger bg-danger-soft" },
  { href: "/police/enquete/drogues", label: "Drogues", text: "Recensement des stupéfiants et trafiquants", icon: Search, tone: "text-[#ff9f43] bg-[rgba(255,159,67,0.12)]" },
  { href: "/police/enquete/interrogatoires", label: "Interrogatoires", text: "Consulter les interrogatoires réalisés", icon: MessageSquare, tone: "text-accent bg-accent-soft" },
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
              <span className={cn("grid size-9 place-items-center rounded-lg", t.tone)}>
                <t.icon aria-hidden className="size-[18px]" />
              </span>
              <p className="mt-4 text-[15px] font-semibold">{t.label}</p>
              <p className="mt-0.5 text-[13px] text-text-2">{t.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
