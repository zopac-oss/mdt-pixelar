import Link from "next/link";
import { Suspense } from "react";
import { ActiveNav, NavList } from "./NavList";
import { UserCard, UserCardSkeleton } from "./UserCard";

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-[var(--sidebar-w)] flex-col border-r border-line bg-panel">
      <Link
        href="/police/dashboard"
        className="flex h-[var(--topbar-h)] shrink-0 items-center gap-3 border-b border-line px-5"
      >
        <span className="grid size-8 place-items-center rounded-lg bg-accent text-[13px] font-bold tracking-tight text-white">
          PX
        </span>
        <span className="leading-tight">
          <span className="block text-[14px] font-semibold">MDT Pixelar</span>
          <span className="block text-[12px] text-text-3">LSPD · BCSO</span>
        </span>
      </Link>

      <nav aria-label="Menu principal" className="flex-1 overflow-y-auto px-3 pt-3 pb-6">
        {/* Le lien actif dépend de l'adresse, connue seulement au chargement */}
        <Suspense fallback={<NavList pathname="" />}>
          <ActiveNav />
        </Suspense>
      </nav>

      <Suspense fallback={<UserCardSkeleton />}>
        <UserCard />
      </Suspense>
    </aside>
  );
}
