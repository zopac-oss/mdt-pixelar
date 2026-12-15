import type { Metadata } from "next";
import { DemoNotice } from "@/components/DemoNotice";
import { groups } from "@/lib/data/demo";
import { PageHeader, Panel } from "@/components/ui";
import { CityMap } from "@/components/CityMap";

export const metadata: Metadata = { title: "Carte de territoire" };

export default function TerritoryPage() {
  const tint = Object.fromEntries(groups.map((g) => [g.zone, g.color]));
  return (
    <>
      <PageHeader title="Carte de territoire" description="Construite depuis les fiches des groupuscules." />
      <DemoNotice />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="h-[min(72vh,760px)] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-panel p-3">
          <CityMap tint={tint} label="Territoires des groupuscules" />
        </div>
        <Panel title="Légende">
          <ul className="divide-y divide-line">
            {groups.map((g) => (
              <li key={g.id} className="flex items-center gap-3 px-5 py-3 text-[13.5px]">
                <span className="size-3 rounded-sm" style={{ background: g.color }} />
                <span className="flex-1 font-medium">{g.name}</span>
                <span className="text-text-3">{g.zone}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
