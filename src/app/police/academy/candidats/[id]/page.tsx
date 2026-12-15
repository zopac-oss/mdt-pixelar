import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { academySessions, candidates } from "@/lib/data/demo";
import { Avatar, Badge, Panel } from "@/components/ui";
import { NoticeButton } from "@/components/NoticeButton";
import Loading from "../../../loading";
import { CANDIDATE_TONE } from "../../tone";

const CRITERIA = ["Présentation et attitude", "Connaissance du règlement", "Mise en situation", "Communication radio", "Test écrit"];

export async function generateMetadata({ params }: PageProps<"/police/academy/candidats/[id]">) {
  const { id } = await params;
  const c = candidates.find((x) => x.id === id);
  return { title: c ? c.rpName : "Candidat introuvable" };
}

export default function CandidatePage({ params }: PageProps<"/police/academy/candidats/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <CandidateView params={params} />
    </Suspense>
  );
}

async function CandidateView({ params }: Pick<PageProps<"/police/academy/candidats/[id]">, "params">) {
  const { id } = await params;
  const c = candidates.find((x) => x.id === id);
  if (!c) notFound();
  const session = academySessions.find((s) => s.id === c.sessionId);
  // Notes de démo réparties sur les critères à partir du score
  const notes = CRITERIA.map((label, i) => ({ label, value: c.score ? Math.max(0, Math.min(20, Math.round(c.score / 5) + ((i * 3) % 5) - 2)) : undefined }));
  const passed = c.score !== undefined && c.score >= 60;

  return (
    <>
      <Link href="/police/academy" className="mb-3 inline-flex text-[13px] text-text-3 transition-colors hover:text-text-2">
        ← Police Academy
      </Link>
      <header className="mb-6 flex flex-wrap items-center gap-4">
        <Avatar name={c.rpName} size={56} />
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] font-semibold tracking-[-0.015em]">{c.rpName}</h1>
          <p className="mt-0.5 text-[13.5px] text-text-2">{c.age} ans · {session?.name} · {session?.zone}</p>
        </div>
        <Badge tone={CANDIDATE_TONE[c.status]}>{c.status}</Badge>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title="Réponses au formulaire">
            <dl className="divide-y divide-line">
              {c.answers.map((a) => (
                <div key={a.q} className="px-5 py-3.5">
                  <dt className="text-[12.5px] text-text-3">{a.q}</dt>
                  <dd className="mt-1 text-[13.5px]">{a.a}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="Notation" action={c.score !== undefined && <span className="tabular text-[13px] font-semibold">{c.score} / 100</span>}>
            <ul className="divide-y divide-line">
              {notes.map((n) => (
                <li key={n.label} className="flex items-center gap-4 px-5 py-3">
                  <span className="flex-1 text-[13.5px]">{n.label}</span>
                  <span className="h-1.5 w-32 overflow-hidden rounded-full bg-raised">
                    {n.value !== undefined && <span className="block h-full rounded-full bg-accent" style={{ width: `${(n.value / 20) * 100}%` }} />}
                  </span>
                  <span className="tabular w-12 text-right text-[13px] text-text-2">{n.value !== undefined ? `${n.value}/20` : "—"}</span>
                </li>
              ))}
            </ul>
            {c.score !== undefined && (
              <p className="border-t border-line px-5 py-3 text-[13.5px]">
                Seuil de réussite : 60 / 100 ·{" "}
                <span className={passed ? "font-semibold text-ok" : "font-semibold text-danger"}>{passed ? "Admissible" : "Non admissible"}</span>
              </p>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Suivi">
            <dl className="divide-y divide-line px-5 text-[13.5px]">
              <div className="flex justify-between py-2.5"><dt className="text-text-3">Contacté</dt><dd>{c.status === "Nouvelle" ? "Non" : "Oui"}</dd></div>
              <div className="flex justify-between py-2.5"><dt className="text-text-3">Entretien fait</dt><dd>{c.status === "Entretien fait" || c.status === "Admis" || c.status === "Éliminé" ? "Oui" : "Non"}</dd></div>
              <div className="flex justify-between py-2.5"><dt className="text-text-3">Présence aux séances</dt><dd className="tabular">{c.attendance !== undefined ? `${c.attendance} %` : "—"}</dd></div>
            </dl>
          </Panel>
          <Panel title="Actions">
            <div className="grid gap-2 p-5">
              <NoticeButton className="justify-center">Convoquer (MP Discord)</NoticeButton>
              <NoticeButton className="justify-center">Marquer « Entretien fait »</NoticeButton>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <NoticeButton variant="primary" className="justify-center">Admettre</NoticeButton>
                <NoticeButton variant="danger" className="justify-center">Éliminer</NoticeButton>
              </div>
              <p className="mt-1 text-[12.5px] text-text-3">Un motif est demandé pour toute décision.</p>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
