import { Suspense } from "react";
import { Sidebar } from "@/components/shell/Sidebar";
import { MenuToggle } from "@/components/shell/MenuToggle";
import { TopNav } from "@/components/shell/TopNav";
import { OpenTabs } from "@/components/shell/OpenTabs";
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
        <header className="sticky top-0 z-10 flex h-[var(--topbar-h)] items-center gap-2 px-3 sm:px-6 lg:justify-center lg:px-8">
          <Suspense fallback={<span className="block size-10 lg:hidden" />}>
            <MenuToggle />
          </Suspense>
          <div className="ml-auto flex h-12 items-center gap-1 rounded-full border border-line bg-panel/85 p-1.5 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.7)] backdrop-blur-md lg:ml-0">
            <Suspense fallback={<UserCardSkeleton />}>
              <UserCard />
            </Suspense>
            <span aria-hidden className="mx-1 hidden h-6 w-px bg-line-strong md:block" />
            <span className="hidden md:block">
              <Suspense fallback={null}>
                <TopNav />
              </Suspense>
            </span>
          </div>
        </header>

        <main id="contenu" className="mx-auto max-w-[1320px] px-4 pt-3 pb-16 sm:px-6 lg:px-8">
          <Suspense fallback={null}>
            <OpenTabs />
          </Suspense>
          {children}
        </main>
      </div>
    </div>
  );
}
