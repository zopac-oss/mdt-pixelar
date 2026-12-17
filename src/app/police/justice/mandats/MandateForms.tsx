"use client";

import { useActionState, useState, useTransition } from "react";
import { Stamp } from "lucide-react";
import { Modal } from "@/components/Modal";
import { CitizenCombo } from "@/components/CitizenCombo";
import { FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { WARRANT_REQUEST_KINDS, WARRANT_TARGET, type WarrantKind } from "@/lib/data/types";
import { requestWarrant, resubmit, type MandateState } from "./actions";

type Opt = { value: string; label: string };

export function RequestModal({ citizens, reports }: { citizens: Opt[]; reports: Opt[] }) {
  return (
    <Modal trigger={<><Stamp aria-hidden className="size-4" />Demander un mandat</>} title="Demande de mandat" subtitle="Elle part au parquet ; le procureur la valide avant qu'un juge la signe." width={620}>
      <RequestForm citizens={citizens} reports={reports} />
    </Modal>
  );
}

function RequestForm({ citizens, reports }: { citizens: Opt[]; reports: Opt[] }) {
  const [state, action] = useActionState<MandateState, FormData>(requestWarrant, {});
  const [kind, setKind] = useState<string>(WARRANT_REQUEST_KINDS[0]);
  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Type" name="kind" required options={[...WARRANT_REQUEST_KINDS]} defaultValue={kind} onChange={(e) => setKind(e.target.value)} />
        <CitizenCombo label="Personne visée" name="citizenId" citizens={citizens.map((c) => ({ id: c.value, name: c.label }))} placeholder="Tapez le nom du citoyen…" />
      </div>
      {WARRANT_TARGET[kind as WarrantKind] && <Input label={WARRANT_TARGET[kind as WarrantKind]!.label} name="place" required placeholder={WARRANT_TARGET[kind as WarrantKind]!.placeholder} />}
      <Input label="Motif" name="reason" required placeholder="Ex. Braquage de la Fleeca de Vinewood" />
      <Textarea label="Faits et éléments" name="facts" placeholder="Ce qui justifie le mandat : témoignages, preuves, rapports…" className="min-h-28" />
      <Select label="Rapport lié" name="reportId" options={reports} allowEmpty placeholder="Aucun" />
      <FormMessage state={state} />
      <SubmitButton>Transmettre au parquet</SubmitButton>
    </form>
  );
}

/** Procureur ou juge : valider / accorder, ou renvoyer / refuser (avec une note obligatoire). */
export function DecisionForm({
  id,
  action,
  okLabel,
  backLabel,
  placeholder,
}: {
  id: string;
  action: (f: FormData) => Promise<void>;
  okLabel: string;
  backLabel: string;
  placeholder: string;
}) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const send = (decision: "ok" | "back") => {
    if (decision === "back" && !note.trim()) return setError("Écrivez la raison : elle est envoyée au demandeur.");
    setError(undefined);
    const f = new FormData();
    f.set("id", id);
    f.set("decision", decision);
    f.set("note", note);
    start(() => action(f));
  };
  return (
    <div className="space-y-3">
      <Textarea label="Observations" name="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={placeholder} className="min-h-24" />
      <FormMessage state={{ error }} />
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={() => send("ok")} className="btn btn-primary disabled:opacity-60">{okLabel}</button>
        <button type="button" disabled={pending} onClick={() => send("back")} className="btn btn-ghost disabled:opacity-60">{backLabel}</button>
      </div>
    </div>
  );
}

export function ResubmitForm({ id, reason, facts, place, placeLabel = "Lieu à perquisitionner" }: { id: string; reason: string; facts?: string; place?: string; placeLabel?: string }) {
  const [state, action] = useActionState<MandateState, FormData>(resubmit, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      {place !== undefined && <Input label={placeLabel} name="place" defaultValue={place} />}
      <Input label="Motif" name="reason" required defaultValue={reason} />
      <Textarea label="Faits et éléments" name="facts" defaultValue={facts} className="min-h-28" />
      <FormMessage state={state} />
      <SubmitButton>Corriger et retransmettre</SubmitButton>
    </form>
  );
}
