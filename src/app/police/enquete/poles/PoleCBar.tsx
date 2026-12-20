import Link from "next/link";
import { headers } from "next/headers";
import { cn } from "@/lib/cn";
import { PoleIcon } from "../PoleIcon";
import { platoon } from "./platoons";

/** Outils d'enquête intégrés au Platoon C : onglets en plus de ceux du pôle. */
export const C_TOOLS = [
  { href: "/police/enquete/dispatch", label: "Dispatch" },
  { href: "/police/enquete/dossiers", label: "Dossiers d'enquête" },
  { href: "/police/enquete/groupuscules", label: "Groupuscules" },
  { href: "/police/enquete/drogues", label: "Drogues" },
] as const;

export const C_TABS = [
  { href: "/police/enquete/poles/c", label: "Vue d'ensemble" },
  { href: "/police/enquete/poles/c?tab=rapports", label: "Rapports" },
  { href: "/police/enquete/poles/c?tab=effectif", label: "Effectif et droits" },
  { href: "/police/enquete/poles/c?tab=salons", label: "Salons" },
] as const;

export const tabClass = (on: boolean) => cn("-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-[13.5px] text-text-2 hover:text-text", on ? "border-accent font-medium text-text" : "border-transparent");

/** En-tête du Platoon C au-dessus des dossiers, groupuscules et drogues. */
export async function PoleCBar() {
  const path = (await headers()).get("x-mdt-path") ?? "";
  const p = platoon("c")!;
  return (
    <>
      <header className="mb-3 flex items-center gap-3">
        <PoleIcon slug="c" size={36} />
        <p className="text-[15px] font-bold tracking-wide uppercase" style={{ color: p.color }}>{p.name} <span className="text-[14px] font-semibold tracking-normal text-text-2 normal-case">· {p.unit}</span></p>
      </header>
      <nav aria-label="Parties du Platoon C" className="mb-5 flex flex-wrap items-center gap-x-1 border-b border-line">
        {C_TABS.map((t) => <Link key={t.href} href={t.href} className={tabClass(false)}>{t.label}</Link>)}
        {C_TOOLS.map((t) => {
          const on = path === t.href || path.startsWith(t.href + "/") || (t.href === "/police/enquete/dossiers" && path.startsWith("/police/enquete/dossiers-partages"));
          return <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={tabClass(on)} style={on ? { borderColor: p.color } : undefined}>{t.label}</Link>;
        })}
      </nav>
    </>
  );
}
