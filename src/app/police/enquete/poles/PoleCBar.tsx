import { headers } from "next/headers";
import { PoleIcon } from "../PoleIcon";
import { platoon } from "./platoons";
import { LinkTabs } from "../ui";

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

/** Bandeau des outils du Platoon C (dossiers, dispatch, groupuscules, drogues) : rappel du Platoon et onglets. */
export async function PoleCBar() {
  const path = (await headers()).get("x-mdt-path") ?? "";
  const p = platoon("c")!;
  return (
    <>
      <p className="mb-2 flex items-center gap-2 text-[13px] text-text-2">
        <PoleIcon slug="c" size={22} />
        {p.name} · {p.unit}
      </p>
      <LinkTabs
        label="Parties du Platoon C"
        tabs={[
          ...C_TABS.map((t) => ({ href: t.href, label: t.label })),
          ...C_TOOLS.map((t) => ({ href: t.href, label: t.label, on: path === t.href || path.startsWith(t.href + "/") || (t.href === "/police/enquete/dossiers" && path.startsWith("/police/enquete/dossiers-partages")) })),
        ]}
      />
    </>
  );
}
