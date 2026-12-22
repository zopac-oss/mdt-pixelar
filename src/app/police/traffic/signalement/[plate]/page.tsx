import { Suspense } from "react";
import { normPlate } from "../../model";
import { VehicleFile } from "../../VehicleFile";
import Loading from "../../../loading";

type Props = PageProps<"/police/traffic/signalement/[plate]">;

export async function generateMetadata({ params }: Props) {
  const { plate } = await params;
  return { title: `Dossier ${normPlate(decodeURIComponent(plate))}` };
}

export default function VehicleFilePage({ params }: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<Props, "params">) {
  const { plate } = await params;
  return <VehicleFile plate={normPlate(decodeURIComponent(plate))} back={{ href: "/police/traffic/signalement", label: "Véhicules signalés" }} />;
}
