import Link from "next/link";
import { BackLink } from "@/components/ui";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { fullName, listAgents } from "@/lib/data";
import { agentProfile } from "@/lib/data/agent-view";
import { getMe, isHighRank } from "@/lib/me";
import { ProfileView } from "@/components/ProfileView";
import { TRAININGS } from "@/lib/unit";
import { canGiveTrainings } from "./access";
import { DivisionsForm, TrainingsForm } from "./AgentAccess";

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
  const self = me?.username === a.id;
  const trainings = !self && canGiveTrainings(me);
  const commands = self ? [] : (me?.commands ?? []);
  return (
    <>
      <BackLink href="/police/organization">Effectifs</BackLink>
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
      >
        {commands.length > 0 && <DivisionsForm username={a.id} mine={commands} current={a.profile?.divisions ?? []} />}
        {trainings && <TrainingsForm username={a.id} all={TRAININGS} current={a.profile?.trainings ?? []} />}
      </ProfileView>
    </>
  );
}
