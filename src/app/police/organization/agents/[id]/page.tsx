import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { fullName, listAgents } from "@/lib/data";
import { agentProfile } from "@/lib/data/agent-view";
import { getMe, isHighRank } from "@/lib/me";
import { ProfileView } from "@/components/ProfileView";

const getAgent = async (id: string) => (await listAgents()).find((a) => a.id === id) ?? null;

export async function generateMetadata({ params }: PageProps<"/police/organization/agents/[id]">) {
  const { id } = await params;
  const a = await getAgent(id);
  return { title: a ? fullName(a) : "Agent introuvable" };
}

export default async function AgentPage({ params }: PageProps<"/police/organization/agents/[id]">) {
  const { id } = await params;
  const [a, me] = await Promise.all([getAgent(id), getMe()]);
  if (!a) notFound();
  return (
    <>
      <Link href="/police/organization" className="mb-3 inline-flex text-[13px] text-text-3 transition-colors hover:text-text-2">← Effectifs</Link>
      <ProfileView
        p={agentProfile(a)}
        actions={
          isHighRank(me) && (
            <Link href={`/police/comptes/${a.id}`} className="btn btn-ghost">
              <Pencil aria-hidden className="size-4" />
              Gérer
            </Link>
          )
        }
      />
    </>
  );
}
