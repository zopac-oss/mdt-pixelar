import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { formatDate } from "@/lib/data";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { ActionForm } from "@/components/ActionForm";
import { Input, Textarea } from "@/components/form";
import { cn } from "@/lib/cn";
import { addCandidate, setSessionStatus } from "../../actions";
import { getPaSession, listCandidates, paSettings } from "../../data";
import { SESSION_STEPS, candidateStatus, scoreOf } from "../../model";
import { StatusTone } from "../../StatusTone";

export const metadata: Metadata = { title: "Session" };

export default async function SessionPage({ params }: PageProps<"/police/academy/sessions/[id]">) {
  const { id } = await params;
  const [session, all, settings] = await Promise.all([getPaSession(id), listCandidates(), paSettings()]);
  if (!session) notFound();
  const candidates = all.filter((c) => c.sessionId === id);
  const current = SESSION_STEPS.indexOf(session.status);

  return (
    <>
      <PageHeader
        back={{ href: "/police/academy", label: "Sessions" }}
        title={session.name}
        description={`Session ${session.type.toLowerCase()} · depuis le ${formatDate(session.start)}${session.end ? ` · fin prévue le ${formatDate(session.end)}` : ""} · formateurs : ${session.trainers.join(", ") || "aucun"}`}
      />

      <ol aria-label="Étape de la session" className="mb-6 grid gap-2 sm:grid-cols-5">
        {SESSION_STEPS.map((step, i) => (
          <li key={step}>
            <form action={setSessionStatus}>
              <input type="hidden" name="id" value={session.id} />
              <input type="hidden" name="status" value={step} />
              <button
                type="submit"
                aria-current={i === current ? "step" : undefined}
                className={cn(
                  "flex h-14 w-full flex-col justify-center rounded-md border px-3 text-left transition-colors duration-150",
                  i === current ? "border-accent bg-accent-soft" : i < current ? "border-line bg-panel text-text-2 hover:bg-hover" : "border-line border-dashed text-text-3 hover:bg-hover",
                )}
              >
                <span className="label-mono text-[10.5px]">Étape {i + 1}</span>
                <span className="text-[13px] font-medium">{step}</span>
              </button>
            </form>
          </li>
        ))}
      </ol>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <DataTable
          searchPlaceholder="Nom ou pseudo Discord"
          filters={["À contacter", "Contacté", "Entretien fait", "Admis", "Éliminé"]}
          columns={[{ label: "Candidat" }, { label: "Discord" }, { label: "Score", align: "right" }, { label: "Verdict" }, { label: "Statut", align: "right" }]}
          rows={candidates.map((c) => {
            const s = scoreOf(c, settings);
            const st = candidateStatus(c);
            return {
              id: c.id,
              href: `/police/academy/candidats/${c.id}`,
              filter: st,
              search: `${c.firstName} ${c.lastName} ${c.discord}`,
              cells: [
                <span key="n" className="font-medium">{c.firstName} {c.lastName}</span>,
                <span key="d" className="ident text-[12.5px] text-text-2">{c.discord}</span>,
                <span key="s" className="ident">{Object.keys(c.scores).length ? `${s.pct} %` : "—"}</span>,
                <span key="v" className={s.verdict === "Admissible" ? "text-ok" : s.verdict === "Non admissible" ? "text-danger" : "text-text-3"}>{s.verdict}</span>,
                <StatusTone key="t" status={st} />,
              ],
            };
          })}
          empty="Aucun candidat dans cette session."
        />

        <Panel title="Ajouter un candidat">
          <ActionForm action={addCandidate.bind(null, session.id)} submit="Ajouter" reset className="space-y-4 p-5">
            <div className="grid grid-cols-2 gap-3">
              <Input label="Prénom RP" name="firstName" required />
              <Input label="Nom RP" name="lastName" required />
              <Input label="Pseudo Discord" name="discord" required />
              <Input label="Âge RP" name="age" type="number" min={18} />
            </div>
            {settings.questions.map((q, i) => (
              <Textarea key={q} label={q} name={`q${i}`} className="min-h-16" />
            ))}
            <p className="text-[12px] text-text-3">Les réponses ne pourront plus être modifiées ensuite.</p>
          </ActionForm>
          {session.status !== "Candidatures ouvertes" && (
            <p className="border-t border-line px-5 py-3 text-[12.5px] text-text-3">
              <Badge tone="warn">À noter</Badge> Les candidatures sont fermées pour cette session.
            </p>
          )}
        </Panel>
      </div>
    </>
  );
}
