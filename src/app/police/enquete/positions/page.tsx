import type { Metadata } from "next";
import { DemoNotice } from "@/components/DemoNotice";
import { fullName, getAgent, units } from "@/lib/data/demo";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { CityMap } from "@/components/CityMap";

export const metadata: Metadata = { title: "Carte des positions" };

const COLOR: Record<string, string> = { "En patrouille": "var(--accent)", "Sur incident": "var(--danger)", "Au poste": "var(--text-3)" };

export default function PositionsPage() {
  return (
    <>
      <PageHeader title="Carte des positions" description="Position des unités en service." />
      <DemoNotice />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="h-[min(72vh,760px)] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-panel p-3">
          <CityMap label="Positions des unités">
            {units.map((u) => (
              <g key={u.callsign}>
                <circle cx={u.x} cy={u.y * 1.3} r="2.4" fill={COLOR[u.status]} fillOpacity="0.25" />
                <circle cx={u.x} cy={u.y * 1.3} r="1.1" fill={COLOR[u.status]} />
                <text x={u.x + 2.6} y={u.y * 1.3 + 1} fontSize="2.6" fill="var(--text)" style={{ fontFamily: "var(--font-sans)", fontWeight: 600 }}>{u.callsign}</text>
              </g>
            ))}
          </CityMap>
        </div>
        <Panel title="Unités">
          <ul className="divide-y divide-line">
            {units.map((u) => (
              <li key={u.callsign} className="px-5 py-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[13px] font-semibold">{u.callsign}</span>
                  <Badge tone={u.status === "Sur incident" ? "danger" : u.status === "En patrouille" ? "accent" : "neutral"}>{u.status}</Badge>
                </div>
                <p className="mt-1 text-[12.5px] text-text-3">{u.agentIds.map((id) => getAgent(id)).filter(Boolean).map((a) => fullName(a!)).join(", ")}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
