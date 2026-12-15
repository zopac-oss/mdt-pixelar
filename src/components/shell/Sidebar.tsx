import Link from "next/link";
import { Suspense } from "react";
import { ActiveNav, NavList, type NavRights } from "./NavList";
import { UserCard, UserCardSkeleton } from "./UserCard";
import { Logo } from "./Logo";
import { canReview, commands, getMe, inDivision, isHighRank } from "@/lib/me";
import { listCandidates } from "@/app/police/academy/data";
import { activeIncidents, listReports } from "@/lib/data";
import { APP_VERSION } from "@/lib/version";
import type { NavAccess } from "@/lib/nav";

/** Ce que l'agent voit dans le menu : ses divisions, le commandement s'il est gradé. */
async function RightsNav() {
  const me = await getMe();
  const high = isHighRank(me);
  const review = canReview(me);
  const access: NavAccess[] = [];
  const pa = inDivision(me, "Police Academy");
  if (pa) access.push("academy");
  if (commands(me, "Police Academy")) access.push("pa-lead");
  if (inDivision(me, "Metropolitan Division")) access.push("metro");
  if (review) access.push("review");
  if (high) access.push("high");
  const [incidents, reports, candidates] = await Promise.all([
    activeIncidents(),
    review ? listReports() : Promise.resolve([]),
    pa ? listCandidates() : Promise.resolve([]),
  ]);
  const rights: NavRights = {
    access,
    badges: { incidents: incidents.length, review: reports.filter((r) => r.status === "Soumis").length,
      candidates: candidates.filter((c) => !c.decision).length,
    },
  };
  return <ActiveNav {...rights} />;
}

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-[var(--sidebar-w)] flex-col border-r border-line bg-panel">
      <Link href="/police/dashboard" className="flex h-[var(--topbar-h)] shrink-0 items-center gap-3 border-b border-line px-4">
        <Logo />
        <span className="leading-tight">
          <span className="block text-[14px] font-semibold tracking-tight">
            MDT <span className="text-accent">Pixelar</span>
          </span>
          <span className="label-mono block text-[10.5px]">LSPD · BCSO</span>
        </span>
      </Link>

      <nav aria-label="Menu principal" className="flex-1 overflow-y-auto px-2.5 pt-3 pb-6">
        <Suspense fallback={<NavList pathname="" access={[]} badges={{}} />}>
          <RightsNav />
        </Suspense>
      </nav>

      <Suspense fallback={<UserCardSkeleton />}>
        <UserCard />
      </Suspense>
      <Link
        href="/police/updates"
        className="ident flex h-8 shrink-0 items-center justify-between border-t border-line px-5 text-[11px] text-text-3 transition-colors duration-150 hover:text-accent-ink"
      >
        <span>v{APP_VERSION}</span>
        <span>Mises à jour</span>
      </Link>
    </aside>
  );
}
