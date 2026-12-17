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
        <PageHeader title="Espace Avocat" description="Vos clients et les dossiers au DOJ qui n'ont pas encore d'avocat." />
        <Content />
      </Gate>
    </Suspense>
  );
}

async function Content() {
  const [me, reports, dir] = await Promise.all([requireMe(), listReports(), directory()]);
  const mine = reports.filter((r) => r.doj?.lawyer === me.username);
  const free = reports.filter((r) => r.status === "Transmis DOJ" && !r.doj?.lawyer);
  return (
    <Tabs
      tabs={[
        { id: "clients", label: "Mes dossiers", count: mine.length, content: <ReportTable reports={mine} dir={dir} mode="avocat" me={me.username} empty="Aucun dossier. Prenez-en un dans « Sans avocat »." /> },
        { id: "libres", label: "Sans avocat", count: free.length, content: <ReportTable reports={free} dir={dir} mode="avocat" me={me.username} empty="Tous les dossiers au DOJ ont un avocat." /> },
      ]}
    />
  );
}
