import Link from "next/link";
import { BackLink, Empty, Panel } from "@/components/ui";
import { X } from "lucide-react";
import { directory, formatDateTime } from "@/lib/data";
import { listAgentNotes, removeAgentNote } from "./notes";
import { NoteForm } from "./NoteForm";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { fullName, listAgents } from "@/lib/data";
import { agentProfile } from "@/lib/data/agent-view";
import { getMe, isHighRank } from "@/lib/me";
import { ProfileView } from "@/components/ProfileView";
import { DIVISION_ROLES, TRAININGS } from "@/lib/unit";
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
  // Notes internes : Command staff, jamais sur son propre profil (la liste est vide côté serveur sinon)
  const staff = !self && isHighRank(me);
  const [notes, dir] = staff ? await Promise.all([listAgentNotes(a.id), directory()]) : [[], null];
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
        {commands.length > 0 && <DivisionsForm username={a.id} mine={commands} current={a.profile?.divisions ?? []} roles={commands.flatMap((d) => DIVISION_ROLES[d] ?? [])} currentRoles={a.profile?.roles ?? []} />}
        {trainings && <TrainingsForm username={a.id} all={TRAININGS} current={a.profile?.trainings ?? []} />}
        {staff && dir && (
          <Panel title="Notes internes">
            {notes.length ? (
              <ul className="divide-y divide-line">
                {notes.map((n) => (
                  <li key={n.id} className="flex items-start gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] whitespace-pre-line">{n.text}</p>
                      <p className="mt-1 text-[12px] text-text-3">{dir.agentName(n.by)} · {formatDateTime(n.at)}</p>
                    </div>
                    <form action={removeAgentNote}>
                      <input type="hidden" name="agent" value={a.id} />
                      <input type="hidden" name="id" value={n.id} />
                      <button type="submit" aria-label="Supprimer la note" title="Supprimer" className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-danger">
                        <X aria-hidden className="size-3.5" />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Aucune note interne.</Empty>
            )}
            <NoteForm agent={a.id} />
          </Panel>
        )}
      </ProfileView>
    </>
  );
}
