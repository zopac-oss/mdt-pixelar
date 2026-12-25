import { GraduationCap } from "lucide-react";
import { Empty, Panel } from "@/components/ui";
import { listAgents } from "@/lib/data";
import type { TrainingEvent } from "@/lib/data/types";
import { commands, isHighRank, nowIso, type Me } from "@/lib/me";
import { list } from "@/lib/store";
import { TRAININGS } from "@/lib/unit";
import { showWhen } from "@/lib/when";
import { DeleteTrainingButton, TrainingModal } from "./TrainingForms";

/** Formations à venir : visibles par tous, programmées par les gradés, la Supervisor team et les Commanding Officers. */
export async function TrainingsPanel({ me, className }: { me: Me; className?: string }) {
  const [events, agents] = await Promise.all([list<TrainingEvent>("training"), listAgents()]);
  const today = (await nowIso()).slice(0, 10);
  const upcoming = events.filter((t) => t.at.slice(0, 10) >= today).sort((a, b) => a.at.localeCompare(b.at));
  const high = isHighRank(me);
  const canTrain = high || me.roles.includes("Supervisor team") || me.commands.length > 0;
  if (!upcoming.length && !canTrain) return null;
  const name = (id?: string) => {
    const a = agents.find((x) => x.id === id);
    return a ? `${a.matricule} | ${a.firstName} ${a.lastName}` : undefined;
  };
  const trainers = agents.filter((a) => a.status !== "Suspendu" && a.profile?.divisions.includes("Police Academy"));
  return (
    <Panel
      title="Formations programmées"
      icon={GraduationCap}
      className={className}
      action={canTrain ? <TrainingModal trainings={[...TRAININGS]} trainers={trainers.map((a) => ({ value: a.id, label: `${a.matricule} | ${a.firstName} ${a.lastName}` }))} /> : undefined}
    >
      {!upcoming.length && <Empty>Aucune formation prévue.</Empty>}
      <ul className="divide-y divide-line">
        {upcoming.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-[13.5px]">
            <span className="tabular shrink-0 sm:w-[150px] text-text-2">{showWhen(t.at)}</span>
            <span className="min-w-[min(100%,14rem)] flex-1 font-medium">
              Formation {t.training}
              {name(t.trainer) && <span className="font-normal text-text-2"> · {name(t.trainer)}</span>}
            </span>
            <span className="text-[12.5px] text-text-3">{t.place}</span>
            {(t.createdBy === me.username || commands(me, "Police Academy")) && <DeleteTrainingButton id={t.id} />}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
