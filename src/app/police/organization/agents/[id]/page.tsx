import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { fullName, getAgent } from "@/lib/data";
import { ProfileView } from "@/components/ProfileView";
import Loading from "../../../loading";

export async function generateMetadata({ params }: PageProps<"/police/organization/agents/[id]">) {
  const { id } = await params;
  const a = getAgent(id);
  return { title: a ? fullName(a) : "Agent introuvable" };
}

export default function AgentPage({ params }: PageProps<"/police/organization/agents/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <AgentView params={params} />
    </Suspense>
  );
}

const ACCRED: Record<string, string[]> = {
  "Command Staff": ["Command Staff", "Validation des rapports", "Négociateur"],
  "Supervisor LSPD": ["Supervisor LSPD", "Validation des rapports", "Lead terrain"],
  "Vérification procédure": ["Vérification procédure", "Formateur PA"],
};

async function AgentView({ params }: Pick<PageProps<"/police/organization/agents/[id]">, "params">) {
  const { id } = await params;
  const a = getAgent(id);
  if (!a) notFound();
  const career = [
    { date: "01/12/2026", text: `Grade actuel : ${a.grade}` },
    { date: "15/10/2026", text: "Passage Officer I" },
    { date: "20/09/2026", text: "Sortie de la Police Academy, Rookie" },
  ].slice(0, a.grade === "Rookie" ? 1 : 3);
  return (
    <>
      <Link href="/police/organization" className="mb-3 inline-flex text-[13px] text-text-3 transition-colors hover:text-text-2">← Effectifs</Link>
      <ProfileView
        p={{
          name: fullName(a),
          matricule: a.matricule,
          grade: a.grade,
          service: a.service,
          division: a.division,
          status: a.status,
          accreditations: a.division ? ACCRED[a.division] ?? [a.division] : [],
          trainings: a.grade === "Rookie" ? ["Police Academy"] : ["Police Academy", "Conduite en poursuite", "Premiers secours"],
          weapons: ["Pistolet de service", ...(a.grade !== "Rookie" ? ["Fusil à pompe"] : [])],
          career,
        }}
      />
    </>
  );
}
