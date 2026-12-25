"use client";

import { useRef, useState, useTransition } from "react";
import { Copy, Plus, Search, Trash2 } from "lucide-react";
import { useArmed } from "@/components/ConfirmAction";
import { FormMessage, Input } from "@/components/form";
import { Badge, Empty } from "@/components/ui";
import { cn } from "@/lib/cn";
import { DEFAULT_TEMPLATE_ID, matchesTemplate, type ReportTemplate } from "../registry/arrest-reports/nouveau/ra-template";
import { deleteTemplate, saveTemplate } from "./actions";

type Draft = { id?: string; label: string; situation: string; body: string };
const toDraft = (t: ReportTemplate): Draft => ({ id: t.id, label: t.label, situation: t.situation ?? "", body: t.body });
const EMPTY: Draft = { label: "", situation: "", body: "" };

/** Champs à remplir, posés à l'endroit du curseur : l'agent les complète dans son rapport. */
const FIELDS = ["Lieu", "Date", "Heure", "Agents", "Nom / Prénom", "Motif", "Véhicule", "Plaque", "Objets saisis", "Infractions retenues", "Coopératif / Hostile / Agressif"];

/** Liste des templates à gauche, écriture à droite. */
export function Builder({ templates, rights }: { templates: ReportTemplate[]; rights: { create: boolean; edit: boolean; admin: boolean } }) {
  const [saved, setSaved] = useState<Draft>(() => (templates[0] ? toDraft(templates[0]) : EMPTY));
  const [draft, setDraft] = useState<Draft>(saved);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  /** Clic en attente : quitter un texte non enregistré demande un second clic. */
  const [leaving, setLeaving] = useState<string>();
  const [pending, start] = useTransition();
  const [armed, setArmed] = useArmed();
  const area = useRef<HTMLTextAreaElement>(null);

  const dirty = draft.label !== saved.label || draft.situation !== saved.situation || draft.body !== saved.body;
  const writable = draft.id ? rights.edit : rights.create;
  const shown = templates.filter((t) => matchesTemplate(t, query));

  function open(key: string, next: Draft, base: Draft = next) {
    if (dirty && leaving !== key) {
      setLeaving(key);
      return setMessage({ error: "Modifications non enregistrées. Cliquez une seconde fois pour les abandonner." });
    }
    setLeaving(undefined);
    setMessage({});
    setArmed(false);
    setSaved(base);
    setDraft(next);
  }

  function edit(patch: Partial<Draft>) {
    setLeaving(undefined);
    setMessage({});
    setDraft((d) => ({ ...d, ...patch }));
  }

  function insert(field: string) {
    const el = area.current;
    const from = el?.selectionStart ?? draft.body.length;
    const to = el?.selectionEnd ?? from;
    const piece = `[${field}]`;
    edit({ body: draft.body.slice(0, from) + piece + draft.body.slice(to) });
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(from + piece.length, from + piece.length);
    });
  }

  function save() {
    const sent = draft;
    start(async () => {
      const r = await saveTemplate(sent);
      if (r.error) return setMessage(r);
      const next = { ...sent, id: r.id };
      setSaved(next);
      setDraft(next);
      setMessage({ ok: "Template enregistrée. Elle est disponible dans la rédaction des RA." });
    });
  }

  function del() {
    if (!armed) return setArmed(true);
    setArmed(false);
    const id = draft.id!;
    start(async () => {
      const r = await deleteTemplate(id);
      if (r.error) return setMessage(r);
      const first = templates.find((t) => t.id !== id);
      const next = first ? toDraft(first) : EMPTY;
      setSaved(next);
      setDraft(next);
      setMessage({ ok: "Template supprimée. Une copie reste dans le journal." });
    });
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
      <section aria-label="Templates" className="card p-3">
        {rights.create && (
          <button type="button" disabled={pending} onClick={() => open("new", EMPTY)} className="btn btn-primary mb-3 h-10 w-full justify-center">
            <Plus aria-hidden className="size-4" />
            Nouvelle template
          </button>
        )}
        <div className="relative mb-2">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
          <input
            aria-label="Rechercher une template"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nom ou situation"
            className="h-10 w-full rounded-md border border-line bg-raised pr-3 pl-9 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent"
          />
        </div>
        <ul className="max-h-[240px] space-y-1 overflow-y-auto lg:max-h-[calc(100dvh-350px)] lg:min-h-[200px]">
          {shown.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                disabled={pending}
                aria-current={draft.id === t.id ? "true" : undefined}
                onClick={() => draft.id !== t.id && open(t.id, toDraft(t))}
                className={cn("w-full rounded-md px-3 py-2.5 text-left transition-colors duration-150", draft.id === t.id ? "bg-accent-soft" : "hover:bg-hover")}
              >
                <span className="block text-[13.5px] font-medium [overflow-wrap:anywhere]">{t.label}</span>
                {t.situation && <span className="mt-0.5 line-clamp-2 block text-[12px] text-text-3 [overflow-wrap:anywhere]">{t.situation}</span>}
              </button>
            </li>
          ))}
        </ul>
        {!shown.length && <Empty>Aucune template trouvée.</Empty>}
      </section>

      <section aria-label="Écriture de la template" className="card min-w-0 p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <h2 className="mr-auto flex min-w-0 items-center gap-2 text-[15px] font-semibold">
            <span className="truncate">{draft.id ? saved.label : "Nouvelle template"}</span>
            {dirty && <Badge tone="warn">Non enregistré</Badge>}
          </h2>
          {draft.id && rights.create && (
            <button type="button" disabled={pending} onClick={() => open("copy", { ...saved, id: undefined, label: `${saved.label} (copie)`.slice(0, 80) }, EMPTY)} className="btn btn-ghost h-10">
              <Copy aria-hidden className="size-4" />
              Dupliquer
            </button>
          )}
          {draft.id && draft.id !== DEFAULT_TEMPLATE_ID && rights.admin && (
            <button type="button" disabled={pending} onClick={del} className={cn("btn h-10", armed ? "btn-danger" : "btn-ghost")}>
              <Trash2 aria-hidden className="size-4" />
              {armed ? "Confirmer ?" : "Supprimer"}
            </button>
          )}
          {writable && (
            <button type="button" disabled={pending || !dirty} onClick={save} className="btn btn-primary h-10 disabled:opacity-50">
              {pending ? "Un instant…" : "Enregistrer"}
            </button>
          )}
        </div>
        {(message.error || message.ok) && (
          <div className="mb-4">
            <FormMessage state={message} />
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Nom de la template" required maxLength={80} readOnly={!writable} value={draft.label} onChange={(e) => edit({ label: e.target.value })} placeholder="Ex. Go fast" />
          <Input label="Situation" maxLength={200} readOnly={!writable} value={draft.situation} onChange={(e) => edit({ situation: e.target.value })} placeholder="Ex. Véhicule intercepté avec de la drogue" />
        </div>
        <label htmlFor="tpl-body" className="mt-4 mb-1.5 block text-[13px] font-medium text-text-2">
          Texte du rapport<span aria-hidden className="text-danger"> *</span>
        </label>
        {writable && (
          <div role="group" aria-label="Insérer un champ à remplir" className="mb-2 flex flex-wrap gap-1.5">
            {FIELDS.map((f) => (
              <button key={f} type="button" onClick={() => insert(f)} className="h-8 rounded-md border border-line bg-raised px-2.5 text-[12.5px] text-text-2 hover:border-accent hover:text-text">
                {f}
              </button>
            ))}
          </div>
        )}
        <textarea
          id="tpl-body"
          ref={area}
          value={draft.body}
          readOnly={!writable}
          maxLength={20000}
          onChange={(e) => edit({ body: e.target.value })}
          className="h-[calc(100dvh-330px)] min-h-[320px] w-full resize-y rounded-md border border-line bg-raised px-3 py-2.5 font-mono text-[13px] leading-relaxed outline-none focus:border-accent"
        />
        <p className="mt-1.5 text-[12px] text-text-3">
          Les boutons posent un champ [à remplir] à l&apos;endroit du curseur.
          {draft.id === DEFAULT_TEMPLATE_ID && " Cette template est déjà en place quand un agent ouvre un nouveau RA."}
        </p>
      </section>
    </div>
  );
}
