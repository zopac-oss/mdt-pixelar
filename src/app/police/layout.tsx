import { Suspense } from "react";
import { Sidebar } from "@/components/shell/Sidebar";
import { GlobalSearch } from "@/components/shell/GlobalSearch";
import { MenuToggle } from "@/components/shell/MenuToggle";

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

      <div className="lg:pl-[var(--sidebar-w)]">
        <header className="sticky top-0 z-10 grid h-[var(--topbar-h)] grid-cols-[auto_minmax(0,1fr)] items-center gap-3 border-b border-line bg-bg/90 px-3 backdrop-blur-md sm:px-6 lg:grid-cols-[1fr_minmax(0,560px)_1fr] lg:gap-4 lg:px-8">
          <span className="lg:min-w-0">
            <Suspense fallback={<span className="block size-10 lg:hidden" />}>
              <MenuToggle />
            </Suspense>
          </span>
          <GlobalSearch />
          <span aria-hidden className="hidden lg:block" />
        </header>

        <main id="contenu" className="mx-auto max-w-[1320px] px-4 pt-5 pb-16 sm:px-6 sm:pt-7 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
