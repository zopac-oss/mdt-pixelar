import type { Metadata } from "next";
import { Suspense } from "react";
import { directory, listReports } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { Gate } from "@/components/Gate";
import { Tabs } from "@/components/Tabs";
import { requireMe } from "@/lib/me";
import Loading from "../../loading";
import { ReportTable } from "../ReportTable";

export const metadata: Metadata = { title: "Avocat" };

export default function LawyerPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Gate rule={{ role: "Avocat" }}>
        <PageHeader title="Espace Avocat" description="Les dossiers où vous êtes désigné avocat, en consultation. Vous recevez une notification à chaque désignation." />
        <Content />
      </Gate>
    </Suspense>
  );
}

async function Content() {
  const [me, reports, dir] = await Promise.all([requireMe(), listReports(), directory()]);
  const mine = reports.filter((r) => r.doj?.lawyer === me.username);
  const waiting = mine.filter((r) => r.status === "Transmis DOJ Division");
  return (
    <Tabs
      tabs={[
        { id: "attente", label: "Attente de jugement", count: waiting.length, content: <ReportTable reports={waiting} dir={dir} mode="avocat" me={me.username} empty="Aucun de vos dossiers n'attend de jugement." /> },
        { id: "clients", label: "Tous mes dossiers", count: mine.length, content: <ReportTable reports={mine} dir={dir} mode="avocat" me={me.username} empty="Aucun dossier où vous êtes désigné avocat." /> },
      ]}
    />
  );
}
