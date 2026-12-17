import type { Metadata } from "next";
import { Suspense } from "react";
import { directory, listReports } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { Gate } from "@/components/Gate";
import { Tabs } from "@/components/Tabs";
import { canReview, requireMe } from "@/lib/me";
import Loading from "../../loading";
import { ReportTable } from "../ReportTable";

export const metadata: Metadata = { title: "Juge" };

export default function JudgePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Gate rule={{ role: "Juge" }}>
        <PageHeader title="Espace Juge" description="Les rapports où vous êtes désigné juge : vous fixez la peine, les chefs d'inculpation et la conclusion finale." />
        <Content />
      </Gate>
    </Suspense>
  );
}

async function Content() {
  const [me, reports, dir] = await Promise.all([requireMe(), listReports(), directory()]);
  const mine = canReview(me) ? reports : reports.filter((r) => r.doj?.judge === me.username);
  const open = mine.filter((r) => r.status === "Transmis DOJ Division" && r.dojStatus !== "Classé sans suite");
  const ready = open.filter((r) => r.dojStatus === "Attente de jugement" || !r.dojStatus || r.dojStatus === "En attente");
  const judged = mine.filter((r) => !!r.judgement);
  return (
    <Tabs
      tabs={[
        { id: "pret", label: "Prêts à juger", count: ready.length, content: <ReportTable reports={ready} dir={dir} mode="juge" me={me.username} empty="Aucun dossier à juger. Vous recevez une notification quand vous êtes désigné." /> },
        { id: "tous", label: "Tous les rapports à la DOJ Division", count: open.length, content: <ReportTable reports={open} dir={dir} mode="juge" me={me.username} empty="Aucun rapport à la DOJ Division." /> },
        { id: "juges", label: "Jugés", count: judged.length, content: <ReportTable reports={judged} dir={dir} mode="juge" me={me.username} empty="Aucun jugement pour l'instant." /> },
      ]}
    />
  );
}
