import type { Metadata } from "next";
import { Suspense } from "react";
import { directory, listReports } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { Gate } from "@/components/Gate";
import { Tabs } from "@/components/Tabs";
import { requireMe } from "@/lib/me";
import Loading from "../../loading";
import { ReportTable } from "../ReportTable";

export const metadata: Metadata = { title: "Juge" };

export default function JudgePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Gate rule={{ role: "Juge" }}>
        <PageHeader title="Espace Juge" description="Rapports à juger. La peine proposée est celle demandée par le procureur." />
        <Content />
      </Gate>
    </Suspense>
  );
}

async function Content() {
  const [me, reports, dir] = await Promise.all([requireMe(), listReports(), directory()]);
  const open = reports.filter((r) => r.status === "Transmis DOJ" && r.dojStatus !== "Classé sans suite");
  const ready = open.filter((r) => r.dojStatus === "Attente de jugement");
  const judged = reports.filter((r) => !!r.judgement);
  return (
    <Tabs
      tabs={[
        { id: "pret", label: "Prêts à juger", count: ready.length, content: <ReportTable reports={ready} dir={dir} mode="juge" me={me.username} empty="Aucun dossier prêt. Le procureur les passe en « Attente de jugement »." /> },
        { id: "tous", label: "Tous les rapports au DOJ", count: open.length, content: <ReportTable reports={open} dir={dir} mode="juge" me={me.username} empty="Aucun rapport au DOJ." /> },
        { id: "juges", label: "Jugés", count: judged.length, content: <ReportTable reports={judged} dir={dir} mode="juge" me={me.username} empty="Aucun jugement pour l'instant." /> },
      ]}
    />
  );
}
