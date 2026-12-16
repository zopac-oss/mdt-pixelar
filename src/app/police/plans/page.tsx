import type { Metadata } from "next";
import { Empty, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Plans opérationnels" };

export default function PlansPage() {
  return (
    <>
      <PageHeader title="Plans opérationnels" description="La marche à suivre pour les interventions majeures." />
      <div className="card">
        <Empty>Aucun plan opérationnel pour l&apos;instant.</Empty>
      </div>
    </>
  );
}
