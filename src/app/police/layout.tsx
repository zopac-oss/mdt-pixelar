import Link from "next/link";
import { Siren } from "lucide-react";
import { Sidebar } from "@/components/shell/Sidebar";
import { GlobalSearch } from "@/components/shell/GlobalSearch";
import { Suspense } from "react";
import { activeIncidents } from "@/lib/data";

async function IncidentCount() {
  const active = (await activeIncidents()).length;
  return (
    <>
      <span className="tabular font-semibold text-text">{active}</span>
      incident{active > 1 ? "s" : ""} en cours
    </>
  );
}

export default function PoliceLayout({ children }: LayoutProps<"/police">) {
  return (
    <div className="min-h-full">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:text-white"
      >
        Aller au contenu
      </a>
      <Sidebar />

      <div className="pl-[var(--sidebar-w)]">
        <header className="sticky top-0 z-20 flex h-[var(--topbar-h)] items-center gap-4 border-b border-line bg-bg/90 px-8 backdrop-blur-md">
          <GlobalSearch />
          <Link
            href="/police/incidents"
            className="ml-auto flex h-9 shrink-0 items-center gap-2 rounded-lg border border-line px-3 text-[13px] whitespace-nowrap text-text-2 transition-colors duration-150 hover:bg-hover hover:text-text"
          >
            <Siren aria-hidden className="size-4 text-danger" />
            <Suspense fallback={<span className="text-text-3">Incidents</span>}>
              <IncidentCount />
            </Suspense>
          </Link>
        </header>

        <main id="contenu" className="mx-auto max-w-[1320px] px-8 pt-7 pb-16">
          {children}
        </main>
      </div>
    </div>
  );
}
