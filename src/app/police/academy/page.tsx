import type { Metadata } from "next";
import { DemoNotice } from "@/components/DemoNotice";
import { BookOpen, Shirt, FileText, Video } from "lucide-react";
import {
  academySessions,
  candidates,
  formatDate,
  fullName,
  getAgent,
  rookieCriteria,
  rookies,
  SESSION_STEPS,
} from "@/lib/data/demo";
import { Avatar, Badge, PageHeader, Panel } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { NoticeButton } from "@/components/NoticeButton";
import { Steps } from "@/components/Steps";
import { Tabs } from "@/components/Tabs";
import { CANDIDATE_TONE } from "./tone";

export const metadata: Metadata = { title: "Police Academy" };


export default function AcademyPage() {
  const current = academySessions.find((s) => s.step !== "Clôturée");
  const archived = academySessions.filter((s) => s.step === "Clôturée");

  const sessions = (
    <div className="space-y-5">
      {current && (
        <Panel title={`${current.name} · ${current.zone}`} action={<span className="text-[12.5px] text-text-3">Du {formatDate(current.start)} au {formatDate(current.end)}</span>}>
          <div className="px-6 pt-5 pb-4">
            <Steps steps={SESSION_STEPS} current={SESSION_STEPS.indexOf(current.step)} label="Étapes de la session" />
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line px-5 py-3.5 text-[13px] text-text-2">
            <span>Formateurs : {current.trainerIds.map((id) => getAgent(id)).filter(Boolean).map((a) => fullName(a!)).join(", ")}</span>
            <span>{candidates.filter((c) => c.sessionId === current.id).length} candidatures</span>
            <span className="ml-auto flex gap-2">
              <NoticeButton className="h-8 px-3">Faire l&apos;appel</NoticeButton>
              <NoticeButton className="h-8 px-3">Passer à l&apos;étape suivante</NoticeButton>
            </span>
          </div>
        </Panel>
      )}
      <Panel title="Archives">
        <ul className="divide-y divide-line">
          {archived.map((s) => {
            const admitted = candidates.filter((c) => c.sessionId === s.id && c.status === "Admis").length;
            return (
              <li key={s.id} className="flex items-center gap-4 px-5 py-3.5 text-[13.5px]">
                <span className="flex-1 font-medium">{s.name} · {s.zone}</span>
                <span className="tabular text-text-3">{formatDate(s.start)} – {formatDate(s.end)}</span>
                <Badge tone="ok">{admitted} admis</Badge>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );

  const applications = (
    <DataTable
      searchPlaceholder="Nom RP du candidat"
      filters={["Nouvelle", "Contacté", "Entretien fait", "Admis", "Éliminé"]}
      columns={[{ label: "Candidat" }, { label: "Session" }, { label: "Âge" }, { label: "Présence" }, { label: "Score" }, { label: "Statut", align: "right" }]}
      rows={candidates.map((c) => {
        const s = academySessions.find((x) => x.id === c.sessionId);
        return {
          id: c.id,
          href: `/police/academy/candidats/${c.id}`,
          filter: c.status,
          search: c.rpName,
          cells: [
            <span key="n" className="flex items-center gap-3 font-medium"><Avatar name={c.rpName} size={30} />{c.rpName}</span>,
            s?.name ?? "—",
            `${c.age} ans`,
            c.attendance !== undefined ? <span key="a" className="tabular">{c.attendance} %</span> : "—",
            c.score !== undefined ? <span key="s" className="tabular">{c.score} / 100</span> : "—",
            <Badge key="b" tone={CANDIDATE_TONE[c.status]}>{c.status}</Badge>,
          ],
        };
      })}
    />
  );

  const tracking = (
    <div className="space-y-5">
      {rookies.map((r) => {
        const a = getAgent(r.agentId)!;
        const ref = getAgent(r.referentId);
        const pct = Math.round((r.validated.length / rookieCriteria.length) * 100);
        const ready = r.validated.length === rookieCriteria.length;
        return (
          <Panel
            key={r.agentId}
            title={`${a.matricule} | ${fullName(a)}`}
            action={<span className="text-[12.5px] text-text-3">Référent : {ref ? fullName(ref) : "—"}</span>}
          >
            <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div>
                <div className="flex items-baseline justify-between">
                  <p className="text-[13px] text-text-2">Progression</p>
                  <p className="tabular text-[13px] font-semibold">{r.validated.length} / {rookieCriteria.length} critères</p>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progression du rookie">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                </div>
                <ul className="mt-4 space-y-1.5">
                  {rookieCriteria.map((c) => {
                    const v = r.validated.find((x) => x.criterion === c);
                    const by = v ? getAgent(v.by) : undefined;
                    return (
                      <li key={c} className="flex items-center gap-3 text-[13.5px]">
                        <span className={v ? "size-2 rounded-full bg-ok" : "size-2 rounded-full bg-line-strong"} />
                        <span className={v ? "flex-1" : "flex-1 text-text-3"}>{c}</span>
                        {v && <span className="text-[12px] text-text-3">{by ? fullName(by) : ""} · {formatDate(v.date)}</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div>
                <p className="text-[13px] text-text-2">Rapports d&apos;arrestation validés : <span className="tabular font-semibold text-text">{r.reportsValidated}</span></p>
                <p className="mt-4 mb-2 text-[13px] text-text-2">Retours des formateurs</p>
                <ul className="space-y-3">
                  {r.notes.map((n, i) => {
                    const au = getAgent(n.author);
                    return (
                      <li key={i} className="rounded-[var(--radius)] bg-raised px-3.5 py-2.5">
                        <p className="text-[13.5px]">{n.text}</p>
                        <p className="mt-1 text-[12px] text-text-3">{au ? fullName(au) : ""} · {formatDate(n.date)}</p>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-4 flex gap-2">
                  <NoticeButton className="h-9">Ajouter un retour</NoticeButton>
                  <NoticeButton variant="primary" className="h-9">{ready ? "Passer Officier" : "Valider un critère"}</NoticeButton>
                </div>
              </div>
            </div>
          </Panel>
        );
      })}
    </div>
  );

  const resources = (
    <ul className="grid gap-4 md:grid-cols-2">
      {[
        { icon: BookOpen, title: "Procédures", text: "Contrôle routier, arrestation, fouille, lecture des droits." },
        { icon: Shirt, title: "Tenue", text: "Tenues réglementaires LSPD et BCSO, accessoires autorisés." },
        { icon: FileText, title: "Documents", text: "Lexique radio, codes 10, modèle de rapport d'arrestation." },
        { icon: Video, title: "Vidéos", text: "Démonstrations de poursuite, de PIT et de menottage." },
      ].map((r) => (
        <li key={r.title}>
          <div className="flex h-full gap-4 rounded-[var(--radius-lg)] border border-line bg-panel p-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-ink">
              <r.icon aria-hidden className="size-5" />
            </span>
            <span>
              <span className="block text-[14.5px] font-semibold">{r.title}</span>
              <span className="mt-0.5 block text-[13.5px] text-text-2">{r.text}</span>
            </span>
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <PageHeader title="Police Academy" description="Sessions, candidatures et suivi des rookies, au même endroit." actions={<NoticeButton variant="primary">Créer une session</NoticeButton>} />
      <DemoNotice />
      <Tabs
        tabs={[
          { id: "sessions", label: "Sessions", content: sessions },
          { id: "candidatures", label: "Candidatures", count: candidates.filter((c) => c.status === "Nouvelle").length, content: applications },
          { id: "suivi", label: "Suivi rookie", count: rookies.length, content: tracking },
          { id: "ressources", label: "Ressources", content: resources },
        ]}
      />
    </>
  );
}
