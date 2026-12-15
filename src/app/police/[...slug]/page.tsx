import Link from "next/link";
import { Suspense } from "react";
import { Hammer } from "lucide-react";
import { findNavItem } from "@/lib/nav";
import { PageHeader, Panel } from "@/components/ui";
import Loading from "../loading";

export default function Pending({ params }: PageProps<"/police/[...slug]">) {
  return (
    <Suspense fallback={<Loading />}>
      <PendingView params={params} />
    </Suspense>
  );
}

async function PendingView({ params }: Pick<PageProps<"/police/[...slug]">, "params">) {
  const { slug } = await params;
  const item = findNavItem("/police/" + slug.join("/"));
  const title = item?.label ?? "Page introuvable";

  return (
    <>
      <PageHeader title={title} />
      <Panel>
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <span className="grid size-11 place-items-center rounded-xl bg-raised text-text-2">
            <Hammer aria-hidden className="size-5" />
          </span>
          <p className="mt-4 text-[15px] font-medium">
            {item ? "Cette page arrive dans une prochaine étape." : "Cette page n'existe pas."}
          </p>
          <p className="mt-1 max-w-[52ch] text-[13.5px] text-text-2">
            {item
              ? "Elle sera reprise du MDT actuel, avec les corrections listées dans le suivi des tâches."
              : "Vérifiez l'adresse ou utilisez le menu à gauche."}
          </p>
          <Link href="/police/dashboard" className="btn btn-ghost mt-6">
            Retour au tableau de bord
          </Link>
        </div>
      </Panel>
    </>
  );
}
