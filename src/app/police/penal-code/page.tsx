import type { Metadata } from "next";
import { listCharges } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { PenalCode } from "./PenalCode";

export const metadata: Metadata = { title: "Code pénal" };

export default function PenalCodePage() {
  return (
    <>
      <PageHeader title="Code pénal" description="Cochez des chefs pour calculer la peine. C'est la même liste que dans le rapport d'arrestation." />
      <PenalCode charges={listCharges()} />
    </>
  );
}
