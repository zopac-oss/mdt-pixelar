import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Check, FileText, Gavel, History, MapPin, Scale, Printer, ScrollText, UserRound, X, Send } from "lucide-react";
import { directory, formatDate, formatDateTime, listWarrants, type ArrestReport } from "@/lib/data";
import { WANTED_KINDS, WARRANT_TARGET, type WarrantRequest } from "@/lib/data/types";
import { Avatar, BackLink, Badge, PageHeader, Panel } from "@/components/ui";
import { get } from "@/lib/store";
import { isHighRank, isOfficer, requireMe } from "@/lib/me";
import { can } from "@/lib/service";
import { RowDelete } from "@/app/police/registry/RowDelete";
import { deleteRequest } from "../actions";
import { photoSrc } from "@/lib/photo";
import { cn } from "@/lib/cn";
import Loading from "../../../loading";
import { decide, execute, prosecute } from "../actions";
import { DecisionForm, ResubmitForm } from "../MandateForms";
import { STATUS_TONE, progress } from "../progress";

export const metadata: Metadata = { title: "Demande de mandat" };

export default function MandatePage({ params }: PageProps<"/police/justice/mandats/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Mandate params={params} />
    </Suspense>
  );
}

function age(birth: string, today: string) {
  const [y, m, d] = birth.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  if (!y) return undefined;
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}

async function Mandate({ params }: Pick<PageProps<"/police/justice/mandats/[id]">, "params">) {
  const { id } = await params;
  const [me, w, dir, warrants] = await Promise.all([requireMe(), get<WarrantRequest>("warrant-request", id), directory(), listWarrants()]);
  if (!w) notFound();
  const report = w.reportId ? await get<ArrestReport>("report", w.reportId) : undefined;
  const c = dir.citizen(w.citizenId);
  const name = dir.citizenName(w.citizenId);
  const wanted = warrants.some((x) => x.citizenId === w.citizenId && x.status === "Actif");
  const steps = progress(w);
  const canDelete = await can(me, "/police/justice/mandats", "admin", isHighRank(me));
  const years = c?.birthDate ? age(c.birthDate, w.requestedAt.slice(0, 10)) : undefined;

  const panel =
    w.status === "Au parquet" && me.roles.includes("Procureur") ? (
      <Panel title="Instruction du parquet" icon={Scale}>
        <div className="space-y-3 px-5 pb-5">
          <p className="text-[13px] text-text-2">Validez pour qu&apos;un juge la signe, ou renvoyez-la avec ce que le demandeur doit revoir.</p>
          <DecisionForm id={w.id} action={prosecute} okLabel="Valider et transmettre au juge" backLabel="Renvoyer au demandeur" placeholder="Observations pour le juge, ou ce que le demandeur doit revoir" />
        </div>
      </Panel>
    ) : w.status === "Au juge" && me.roles.includes("Juge") ? (
      <Panel title="Décision du juge" icon={Gavel}>
        <div className="space-y-3 px-5 pb-5">
          <p className="text-[13px] text-text-2">
            {WANTED_KINDS.includes(w.kind) ? "Accordé, le mandat devient actif : il apparaît sur la fiche du citoyen et dans le Most wanted." : w.kind === "Mandat de réquisition" ? "Accordé, la réquisition peut être présentée." : "Accordé, la perquisition peut avoir lieu."}
          </p>
          <DecisionForm id={w.id} action={decide} okLabel="Accorder le mandat" backLabel="Refuser" placeholder="Conditions, durée, ou motif du refus" />
        </div>
      </Panel>
    ) : w.status === "Renvoyé" && w.requestedBy === me.username ? (
      <Panel title="Corriger la demande" icon={ScrollText}>
        <div className="px-5 pb-5">
          <ResubmitForm id={w.id} reason={w.reason} facts={w.facts} place={WARRANT_TARGET[w.kind] ? (w.place ?? "") : undefined} placeLabel={WARRANT_TARGET[w.kind]?.label} />
        </div>
      </Panel>
    ) : w.status === "Accordé" && isOfficer(me) ? (
      <Panel title="Exécution" icon={Check}>
        <form action={execute} className="space-y-3 px-5 pb-5">
          <input type="hidden" name="id" value={w.id} />
          <p className="text-[13px] text-text-2">Une fois l&apos;arrestation ou la perquisition faite, marquez le mandat exécuté.</p>
          <button className="btn btn-primary">Marquer exécuté</button>
        </form>
      </Panel>
    ) : (
      <Panel title="Suivi" icon={History}>
        <p className="px-5 pb-5 text-[13px] text-text-2">
          {w.status === "Au parquet" ? "En attente d'un procureur." : w.status === "Au juge" ? "En attente de la signature d'un juge." : w.status === "Renvoyé" ? "Renvoyée au demandeur pour correction." : w.status === "Refusé" ? "Le juge a refusé ce mandat." : w.status === "Exécuté" ? "Mandat exécuté." : "Mandat accordé."}
        </p>
      </Panel>
    );

  return (
    <>
      <BackLink href="/police/justice/mandats">Mandats</BackLink>
      <PageHeader
        title={`${w.kind} contre ${name}`}
        description={`Demandé le ${formatDateTime(w.requestedAt)} par ${dir.agentName(w.requestedBy)}`}
        actions={
          <div className="flex items-center gap-2">
            {(w.status === "Accordé" || w.status === "Exécuté") && (
              <Link href={`/police/justice/mandats/${w.id}/imprimer`} className="btn btn-ghost h-9">
                <Printer size={15} aria-hidden /> Imprimer
              </Link>
            )}
            {(w.status === "Accordé" || w.status === "Exécuté") && (
              <Link href={`/police/justice/mandats/${w.id}/imprimer?discord=1`} className="btn btn-ghost h-9">
                <Send size={15} aria-hidden /> Envoyer sur Discord
              </Link>
            )}
            <span className="font-mono text-[12.5px] text-text-3">{w.number}</span>
            <Badge tone={STATUS_TONE[w.status]}>{w.status}</Badge>
            {canDelete && <RowDelete action={deleteRequest.bind(null, w.id, true)} label={`la demande ${w.number}`} />}
          </div>
        }
      />

      <ol aria-label="Étapes de la demande" className="card mb-5 grid gap-3 p-4 sm:grid-cols-5 sm:gap-0 sm:px-2 sm:py-5">
        {steps.map((s, i) => (
          <li key={s.label} className="relative flex items-center gap-3 sm:flex-col sm:gap-2 sm:text-center">
            {i > 0 && <span aria-hidden className={cn("absolute top-3.5 right-1/2 hidden h-0.5 w-full -translate-x-3.5 sm:block", s.done ? (s.bad ? "bg-danger" : "bg-accent") : "bg-line-strong")} />}
            <span className={cn("relative z-[1] grid size-7 shrink-0 place-items-center rounded-full border-2", s.bad ? "border-danger bg-danger text-white" : s.done ? "border-accent bg-accent text-white" : "border-line-strong bg-panel text-text-3")}>
              {s.bad ? <X aria-hidden className="size-3.5" /> : s.done ? <Check aria-hidden className="size-3.5" /> : <span className="text-[11px]">{i + 1}</span>}
            </span>
            <span>
              <span className={cn("block text-[13px] font-medium", !s.done && "text-text-2")}>{s.label}</span>
              <span className="tabular block text-[12px] text-text-3">{s.done && s.date ? formatDate(s.date) : "En attente"}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <Panel title={WANTED_KINDS.includes(w.kind) ? "Personne recherchée" : "Personne visée"} icon={UserRound}>
            <div className="px-5 pb-5">
              <div className="flex items-center gap-3 rounded-md border border-line bg-raised p-3">
                <Avatar name={name} size={44} photo={c ? photoSrc("citizen", c.id, c.photo) : undefined} />
                <div className="min-w-0 flex-1">
                  <Link href={`/police/citizens/${w.citizenId}`} className="block truncate font-semibold hover:text-accent-ink">{name}</Link>
                  <span className="block text-[12.5px] text-text-3">{[years !== undefined ? `${years} ans` : "", c?.job, c?.phone].filter(Boolean).join(" · ") || "—"}</span>
                </div>
                {wanted && <Badge tone="danger">Recherché</Badge>}
              </div>
            </div>
          </Panel>
          <Panel title="Motif et faits" icon={ScrollText}>
            <div className="space-y-2 px-5 pb-5 text-[13.5px]">
              <p className="font-medium">{w.reason}</p>
              {w.place && <p className="flex items-center gap-1.5 text-text-2"><MapPin aria-hidden className="size-4 text-text-3" />{w.place}</p>}
              {w.facts && <p className="whitespace-pre-wrap text-text-2">{w.facts}</p>}
            </div>
          </Panel>
          {report && (
            <Panel title="Rapport lié" icon={FileText}>
              <Link href={`/police/registry/arrest-reports/${report.id}`} className="mx-5 mb-5 flex items-center justify-between gap-3 rounded-md border border-line px-3 py-2.5 text-[13.5px] hover:bg-hover">
                <span className="truncate">{report.title}</span>
                <span className="font-mono text-[12px] text-text-3">{report.number}</span>
              </Link>
            </Panel>
          )}
        </div>
        <div className="space-y-5">
          {panel}
          {(w.prosecutorNote || w.judgeNote) && (
            <Panel title="Observations">
              <dl className="space-y-3 px-5 pb-5 text-[13px]">
                {w.prosecutorNote && (<div><dt className="text-text-3">Parquet</dt><dd className="whitespace-pre-wrap">{w.prosecutorNote}</dd></div>)}
                {w.judgeNote && (<div><dt className="text-text-3">Juge</dt><dd className="whitespace-pre-wrap">{w.judgeNote}</dd></div>)}
              </dl>
            </Panel>
          )}
          <Panel title="Historique" icon={History}>
            <ol className="space-y-2.5 px-5 pb-5">
              {[...w.history].reverse().map((h, i) => (
                <li key={i} className="text-[13px]">
                  <span className="block">{h.action}</span>
                  <span className="block text-[12px] text-text-3">{formatDateTime(h.at)} · {dir.agentName(h.by)}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}
