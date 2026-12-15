import type { Metadata } from "next";
import { DemoNotice } from "@/components/DemoNotice";
import { drugs, groups } from "@/lib/data/demo";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";

export const metadata: Metadata = { title: "Drogues" };

export default function DrugsPage() {
  return (
    <>
      <PageHeader title="Drogues" description="Prix de rue relevés et zones de vente, reliés aux groupuscules." />
      <DemoNotice />
      <DataTable
        searchPlaceholder="Drogue, zone ou groupuscule"
        filters={["Hausse", "Stable", "Baisse"]}
        columns={[{ label: "Drogue" }, { label: "Prix de rue" }, { label: "Zones" }, { label: "Groupuscules" }, { label: "Tendance", align: "right" }]}
        rows={drugs.map((d) => {
          const gs = groups.filter((g) => g.drugs.includes(d.name));
          return {
            id: d.name,
            filter: d.trend,
            search: `${d.name} ${d.zones.join(" ")} ${gs.map((g) => g.name).join(" ")}`,
            cells: [
              <span key="n" className="font-medium">{d.name}</span>,
              d.price,
              d.zones.join(", "),
              <span key="g" className="flex flex-wrap gap-2">
                {gs.length ? gs.map((g) => (
                  <span key={g.id} className="inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full" style={{ background: g.color }} />
                    {g.name}
                  </span>
                )) : "—"}
              </span>,
              <Badge key="t" tone={d.trend === "Hausse" ? "danger" : d.trend === "Baisse" ? "ok" : "neutral"}>{d.trend}</Badge>,
            ],
          };
        })}
      />
    </>
  );
}
