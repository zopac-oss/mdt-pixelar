import { Suspense } from "react";
import { Sidebar } from "@/components/shell/Sidebar";
import { MenuToggle } from "@/components/shell/MenuToggle";
import { GlobalSearch } from "@/components/shell/GlobalSearch";
import { UserCard, UserCardSkeleton } from "@/components/shell/UserCard";

export default function PoliceLayout({ children }: LayoutProps<"/police">) {
  return (
    <div className="min-h-full">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:text-on-accent"
      >
        Aller au contenu
      </a>
      <Sidebar />

      <div className="app-content lg:pl-[calc(var(--sidebar-w)+var(--gutter))]">
        <header className="group/top sticky top-0 z-20 flex h-[var(--topbar-h)] items-center gap-2 px-3 sm:px-6 lg:grid lg:grid-cols-[1fr_minmax(0,560px)_1fr] lg:gap-4 lg:px-8">
          <span className="shrink-0">
            <Suspense fallback={<span className="block size-10 lg:hidden" />}>
              <MenuToggle />
            </Suspense>
          </span>
          <div className="min-w-0 flex-1">
            <GlobalSearch />
          </div>
          {/* Téléphone : la recherche prend toute la barre pendant qu'on écrit */}
          <div className="flex shrink-0 justify-end max-sm:group-has-[input[type=search]:focus]/top:hidden">
            <div className="flex h-11 items-center rounded-full border border-line bg-panel p-1 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.7)]">
              <Suspense fallback={<UserCardSkeleton />}>
                <UserCard />
              </Suspense>
            </div>
          </div>
        </header>

        <main id="contenu" className="px-4 pt-3 pb-16 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
