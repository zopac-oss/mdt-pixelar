import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate } from "@/components/Gate";
import { PageHeader } from "@/components/ui";
import { serviceDocs, HOME_IMAGES } from "@/lib/service";
import { DocImageForm } from "./DocImageForm";
import { StampGallery, type Preset } from "./StampGallery";

const PRESETS: Preset[] = [
  { file: "tampon-lspd.svg", label: "LSPD", kind: "stamp" },
  { file: "tampon-division-doj.svg", label: "DOJ Division", kind: "stamp" },
  { file: "tampon-tribunal.svg", label: "Tribunal (juge)", kind: "stamp" },
  { file: "tampon-parquet.svg", label: "Parquet (procureur)", kind: "stamp" },
  { file: "tampon-avocat.svg", label: "Barreau (avocat)", kind: "stamp" },
  { file: "tampon-command-staff.svg", label: "Command Staff", kind: "stamp" },
  { file: "tampon-traffic.svg", label: "Traffic Division", kind: "stamp" },
  { file: "tampon-metro.svg", label: "Metropolitan Division", kind: "stamp" },
  { file: "tampon-k9.svg", label: "K9", kind: "stamp" },
  { file: "tampon-bomb-squad.svg", label: "Bomb Squad", kind: "stamp" },
  { file: "tampon-academy.svg", label: "Police Academy", kind: "stamp" },
  { file: "tampon-copie-conforme.svg", label: "Copie conforme", kind: "stamp" },
  { file: "tampon-confidentiel.svg", label: "Confidentiel", kind: "stamp" },
  { file: "tampon-urgent.svg", label: "Urgent", kind: "stamp" },
  { file: "filigrane-lspd.svg", label: "Filigrane LSPD", kind: "watermark" },
  { file: "filigrane-doj.svg", label: "Filigrane DOJ Division", kind: "watermark" },
  { file: "filigrane-division-doj.svg", label: "Filigrane DOJ Division", kind: "watermark" },
  { file: "filigrane-academy.svg", label: "Filigrane Police Academy", kind: "watermark" },
  { file: "filigrane-k9.svg", label: "Filigrane K9", kind: "watermark" },
  { file: "filigrane-bomb-squad.svg", label: "Filigrane Bomb Squad", kind: "watermark" },
];

export const metadata: Metadata = { title: "Documents imprimés" };

async function Documents() {
  const docs = await serviceDocs();
  return (
    <>
      <PageHeader
        title="Documents imprimés"
        description="Rapports, casiers, convocations, dépositions et dossiers portent ces images. Sans image du service, le sceau du LSPD reste en place."
      />
      <div className="space-y-4">
        <DocImageForm name="logo" title="Logo" hint="En tête de chaque page et sur les pages de garde." current={!!docs.logo} fallback="Sceau du LSPD" />
        <DocImageForm name="stamp" title="Tampon" hint="Posé à côté des signatures." current={!!docs.stamp} fallback="Pas de tampon" />
        <DocImageForm name="watermark" title="Filigrane" hint="Imprimé très clair au centre de chaque page, sous le texte. Un sceau ou un emblème simple rend le mieux." current={!!docs.watermark} fallback="Pas de filigrane" />
      </div>
      <section aria-labelledby="accueil" className="mt-8">
        <h2 id="accueil" className="text-[15px] font-semibold">Images de fond de l&apos;accueil</h2>
        <p className="mt-1 mb-4 text-[13px] text-text-2">Jusqu&apos;à trois photos, en haut du tableau de bord ; elles défilent toutes les 8 secondes. Une photo large (16:9) rend le mieux.</p>
        <div className="grid gap-4 lg:grid-cols-3">
          {HOME_IMAGES.map((h, i) => (
            <DocImageForm key={h} name={h} title={`Fond ${i + 1}`} hint="Affichée derrière le titre de l'accueil." current={!!docs[h]} fallback="Pas d'image" wide />
          ))}
        </div>
      </section>

      <section aria-labelledby="modeles" className="mt-8">
        <h2 id="modeles" className="text-[15px] font-semibold">Modèles par pôle</h2>
        <p className="mt-1 mb-4 text-[13px] text-text-2">
          Un clic pose le modèle comme tampon ou filigrane du service. Les rapports du K9 et du Bomb Squad prennent tout seuls les leurs, et les mandats le tampon du Tribunal à côté de la signature du juge.
        </p>
        <StampGallery presets={PRESETS} />
      </section>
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
