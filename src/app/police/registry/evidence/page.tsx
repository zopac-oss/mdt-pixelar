import type { Metadata } from "next";
import { DemoNotice } from "@/components/DemoNotice";
import { Camera } from "lucide-react";
import { evidence, formatDateTime, fullName, getAgent } from "@/lib/data/demo";
import { Badge, PageHeader } from "@/components/ui";
import { NoticeButton } from "@/components/NoticeButton";

export const metadata: Metadata = { title: "Photos preuves" };

export default function EvidencePage() {
  return (
    <>
      <PageHeader title="Photos preuves" description="Les photos sont visibles seulement par les agents connectés." actions={<NoticeButton variant="primary">Ajouter des photos</NoticeButton>} />
      <DemoNotice />
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {evidence.map((p) => {
          const a = getAgent(p.agentId);
          return (
            <li key={p.id} className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-panel">
              <div className="relative grid aspect-[4/3] place-items-center bg-raised text-text-3">
                <Camera aria-hidden className="size-7" />
                <Badge className="absolute top-2.5 left-2.5">{p.tag}</Badge>
              </div>
              <div className="px-4 py-3">
                <p className="truncate text-[13.5px] font-medium">{p.title}</p>
                <p className="mt-0.5 truncate text-[12.5px] text-text-3">{p.linkedTo}</p>
                <p className="mt-0.5 text-[12px] text-text-3">{a ? fullName(a) : "—"} · {formatDateTime(p.date)}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
