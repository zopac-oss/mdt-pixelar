import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate } from "@/components/Gate";
import { PageHeader } from "@/components/ui";
import { serviceDocs } from "@/lib/service";
import { DocImageForm } from "./DocImageForm";

export const metadata: Metadata = { title: "Documents imprimés" };

async function Documents() {
  const docs = await serviceDocs();
  return (
    <>
      <PageHeader
        title="Documents imprimés"
        description="Rapports, casiers, convocations, dépositions et dossiers portent ces images. Sans image du service, le sceau du LSPD reste en place."
      />
      <div className="max-w-[820px] space-y-4">
        <DocImageForm name="logo" title="Logo" hint="En tête de chaque page et sur les pages de garde." current={!!docs.logo} fallback="Sceau du LSPD" />
        <DocImageForm name="stamp" title="Tampon" hint="Posé à côté des signatures." current={!!docs.stamp} fallback="Pas de tampon" />
        <DocImageForm name="watermark" title="Filigrane" hint="Imprimé très clair au centre de chaque page, sous le texte. Un sceau ou un emblème simple rend le mieux." current={!!docs.watermark} fallback="Pas de filigrane" />
      </div>
    </>
  );
}

export default function DocumentsPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">
        <Documents />
      </Gate>
    </Suspense>
  );
}
