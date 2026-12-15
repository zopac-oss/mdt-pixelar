import Link from "next/link";
import type { Metadata } from "next";
import { CalendarRange } from "lucide-react";
import { formatDate, listAgents } from "@/lib/data";
import { PageHeader, Badge, Empty } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Input, Select } from "@/components/form";
import { createSession } from "./actions";
import { listCandidates, listPaSessions } from "./data";
import { SESSION_STEPS, candidateStatus } from "./model";

export const metadata: Metadata = { title: "Sessions Police Academy" };

export default async function SessionsPage() {
  const [sessions, candidates, agents] = await Promise.all([listPaSessions(), listCandidates(), listAgents()]);
  const trainers = agents.filter((a) => a.profile?.divisions.includes("Police Academy"));
  const open = sessions.filter((s) => s.status !== "Clôturée");
  const archived = sessions.filter((s) => s.status === "Clôturée");

  return (
    <>
      <PageHeader title="Sessions" description="Une session = une promotion. Candidatures, entretiens, formation et notation s'y rattachent." />

      <details className="group mb-6 rounded-[var(--radius-lg)] border border-line bg-panel">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 font-semibold">
          <span aria-hidden className="size-[7px] bg-accent" />
          Créer une session
          <span className="ml-auto text-[12.5px] font-normal text-text-3 group-open:hidden">Ouvrir</span>
        </summary>
        <ActionForm action={createSession} submit="Créer la session" reset className="border-t border-line p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Input label="Nom" name="name" required placeholder="Ex. Session 12" />
            <Select label="Type" name="type" required options={["Nord", "Sud"]} />
            <Input label="Début" name="start" type="date" required />
            <Input label="Fin (prévue)" name="end" type="date" />
          </div>
          <fieldset className="mt-4">
            <legend className="mb-2 text-[13px] font-medium text-text-2">Formateurs</legend>
            {trainers.length ? (
              <div className="flex flex-wrap gap-2">
                {trainers.map((a) => (
                  <label key={a.id} className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-line bg-raised px-3 text-[13px] has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
                    <input type="checkbox" name="trainers" value={`${a.matricule} | ${a.firstName} ${a.lastName}`} className="accent-[var(--accent)]" />
                    <span className="ident text-accent-ink">{a.matricule}</span> {a.firstName} {a.lastName}
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-text-3">Aucun agent dans la Police Academy pour l&apos;instant.</p>
            )}
          </fieldset>
        </ActionForm>
      </details>

      {open.length ? (
        <ul className="grid gap-4 lg:grid-cols-2">
          {open.map((s) => {
            const mine = candidates.filter((c) => c.sessionId === s.id);
            const admitted = mine.filter((c) => candidateStatus(c) === "Admis").length;
            return (
              <li key={s.id}>
                <Link href={`/police/academy/sessions/${s.id}`} className="row-link block rounded-[var(--radius-lg)] border border-line bg-panel">
                  <div className="flex items-center gap-3 border-b border-line px-5 py-4">
                    <CalendarRange aria-hidden className="size-5 text-accent" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{s.name}</span>
                      <span className="block text-[12.5px] text-text-3">
                        Session {s.type.toLowerCase()} · depuis le {formatDate(s.start)}
                        {s.end && ` · fin prévue le ${formatDate(s.end)}`}
                      </span>
                    </span>
                    <Badge tone="accent" className="shrink-0">{s.status}</Badge>
                  </div>
                  <div className="px-5 py-4">
                    <p className="label-mono mb-2">Étape {SESSION_STEPS.indexOf(s.status) + 1} sur {SESSION_STEPS.length}</p>
                    <div aria-hidden className="grid grid-cols-5 gap-1">
                      {SESSION_STEPS.map((step, i) => (
                        <span key={step} className={`h-1.5 rounded-sm ${i <= SESSION_STEPS.indexOf(s.status) ? "bg-accent" : "bg-raised"}`} />
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-6 border-t border-line px-5 py-3 text-[12.5px] text-text-3">
                    <span><span className="ident text-text">{mine.length}</span> candidat{mine.length > 1 ? "s" : ""}</span>
                    <span><span className="ident text-ok">{admitted}</span> admis</span>
                    <span className="truncate">{s.trainers.length ? s.trainers.join(", ") : "Aucun formateur"}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-line bg-panel">
          <Empty>Aucune session en cours. Créez la prochaine promotion ci-dessus.</Empty>
        </div>
      )}

      {archived.length > 0 && (
        <section className="mt-8">
          <h2 className="label-mono mb-3">Archives</h2>
          <ul className="divide-y divide-line rounded-[var(--radius-lg)] border border-line bg-panel">
            {archived.map((s) => {
              const n = candidates.filter((c) => c.sessionId === s.id);
              return (
                <li key={s.id}>
                  <Link href={`/police/academy/sessions/${s.id}`} className="row-link flex items-center gap-4 px-5 py-3">
                    <span className="flex-1 font-medium">{s.name}</span>
                    <span className="text-[12.5px] text-text-3">{s.type} · {formatDate(s.start)}</span>
                    <span className="ident text-[12.5px] text-text-2">{n.filter((c) => candidateStatus(c) === "Admis").length}/{n.length} admis</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
