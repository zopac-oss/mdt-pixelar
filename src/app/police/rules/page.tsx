import type { Metadata } from "next";
import { Empty, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Règlement intérieur" };

export default function RulesPage() {
  return (
    <>
      <PageHeader title="Règlement intérieur" description="Les règles de service du LSPD et du BCSO." />
      <div className="card">
        <Empty>Le règlement n&apos;a pas encore été ajouté.</Empty>
      </div>
    </>
  );
}
