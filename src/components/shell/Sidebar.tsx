import Link from "next/link";
import { Suspense } from "react";
import { ActiveNav, NavList, type NavRights } from "./NavList";
import { Logo } from "./Logo";
import { canFlagCitizen, canReview, commands, getMe, inDivision, inDojChat, isHighRank, isOfficer } from "@/lib/me";
import { APP_VERSION } from "@/lib/version";
import type { NavAccess } from "@/lib/nav";
import { OPEN_GROUPS, permRules } from "@/lib/service";
import { NAV } from "@/lib/nav";
import { metroAccess, myPoles } from "@/app/police/enquete/access";

/** Ce que l'agent voit dans le menu : ses divisions, le commandement s'il est gradé. */
async function RightsNav() {
  const me = await getMe();
  const high = isHighRank(me);
  const review = canReview(me);
  const access: NavAccess[] = [];
  const pa = inDivision(me, "Police Academy");
  if (pa) access.push("academy");
  if (isOfficer(me)) access.push("officer");
  if (commands(me, "Police Academy")) access.push("pa-lead");
  if (inDivision(me, "Traffic Division")) access.push("traffic");
  const metro = await metroAccess(me);
  if (metro.inMetro) access.push("metro");
  if (metro.command && metro.inMetro) access.push("metro-command");
  // Pôles Metro : un lien par pôle de l'agent ; les outils d'enquête suivent le C Platoon
  for (const p of myPoles(metro)) access.push(`pole-${p.slug}` as NavAccess);
  if (review) access.push("review");
  if (inDojChat(me)) access.push("doj");
  if (high) access.push("high");
  if (canFlagCitizen(me)) access.push("spv");
  if (me?.roles.includes("Procureur")) access.push("prosecutor");
  if (me?.roles.includes("Juge")) access.push("judge");
  if (me?.roles.includes("Avocat")) access.push("lawyer");
  // Réglages du commandement (Permissions) : « voir » refusé cache la page, permis l'affiche
  const mine = me ? ((await permRules())[me.grade] ?? {}) : {};
  const open = new Set(NAV.filter((g) => OPEN_GROUPS.includes(g.key)).flatMap((g) => g.items.map((i) => i.href)));
  const hidden = Object.entries(mine).filter(([h, r]) => r.view === 0 && !open.has(h)).map(([h]) => h);
  // Un Platoon ne s'affiche qu'avec son rôle : « Voir » permis ne l'ouvre pas
  const shown = Object.entries(mine).filter(([h, r]) => r.view === 1 && !h.startsWith("/police/enquete/poles/")).map(([h]) => h);
  const rights: NavRights = { access, badges: {}, hidden, shown };
  return <ActiveNav {...rights} />;
}

export function Sidebar() {
  return (
    <aside
      id="menu-lateral"
      className="app-sidebar card fixed top-[var(--gutter)] bottom-[var(--gutter)] left-[var(--gutter)] z-30 flex w-[var(--sidebar-w)] flex-col !rounded-[18px] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)]"
    >
      <Link href="/police/dashboard" className="flex shrink-0 items-center gap-3 px-4 pt-4 pb-3">
        <Logo size={44} />
        <span className="leading-tight">
          <span className="block text-[16px] font-bold tracking-[0.18em]">LSPD</span>
          <span className="block text-[10px] font-medium tracking-[0.18em] text-text-3">MOBILE DATA TERMINAL</span>
        </span>
      </Link>

      <nav aria-label="Menu principal" className="flex-1 overflow-y-auto px-2.5 pt-1 pb-6">
        <Suspense fallback={<NavList pathname="" access={[]} badges={{}} />}>
          <RightsNav />
        </Suspense>
      </nav>

      <Link
        href="/police/updates"
        className="flex h-10 shrink-0 items-center justify-between border-t border-line px-5 text-[11.5px] text-text-3 transition-colors duration-150 hover:text-text-2"
      >
        <span>v{APP_VERSION}</span>
        <span>Mises à jour</span>
      </Link>
    </aside>
  );
}
