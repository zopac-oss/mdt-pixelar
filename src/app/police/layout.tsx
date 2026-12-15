import { Sidebar } from "@/components/shell/Sidebar";
import { GlobalSearch } from "@/components/shell/GlobalSearch";
import { Crumb } from "@/components/shell/Crumb";
import { Suspense } from "react";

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

      <div className="pl-[var(--sidebar-w)]">
        <header className="sticky top-0 z-20 grid h-[var(--topbar-h)] grid-cols-[1fr_minmax(0,560px)_1fr] items-center gap-4 border-b border-line bg-bg/90 px-8 backdrop-blur-md">
          <Suspense fallback={<span aria-hidden />}>
            <Crumb />
          </Suspense>
          <GlobalSearch />
          <span aria-hidden />
        </header>

        <main id="contenu" className="mx-auto max-w-[1320px] px-8 pt-7 pb-16">
          {children}
        </main>
      </div>
    </div>
  );
}
