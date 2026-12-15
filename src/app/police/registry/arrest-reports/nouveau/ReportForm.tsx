"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Minus, Plus, Search, X } from "lucide-react";
import type { Charge, ChargeCategory } from "@/lib/data/types";
import { Badge, CategoryBadge } from "@/components/ui";
import { FormMessage } from "@/components/form";
import { saveReport, type ReportState } from "../actions";
import { cn } from "@/lib/cn";

type Option = { id: string; name: string; detail?: string };

const SEVERITY: ChargeCategory[] = ["Contravention", "Délit mineur", "Délit majeur", "Crime"];
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const money = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} $`;

const BLOCKS = [
  { label: "Contexte", text: "CONTEXTE DE L'INTERVENTION\nLe [date] vers [heure], nous avons été appelés pour [motif] à [lieu].\n" },
  { label: "Unités", text: "UNITÉS INTERVENANTES\n[Liste des unités et de leurs rôles]\n" },
  { label: "Arrestation et droits", text: "ARRESTATION ET DROITS\nL'individu a été interpellé à [heure]. Ses droits lui ont été lus à [heure]. Il [a / n'a pas] demandé un avocat.\n" },
  { label: "Interrogatoire", text: "INTERROGATOIRE\n[Résumé des déclarations]\n" },
];

function Section({ n, title, children, aside }: { n: number; title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-line bg-panel">
      <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
        <span className="tabular grid size-6 place-items-center rounded-full bg-raised text-[12px] font-semibold text-text-2">{n}</span>
        <h2 className="flex-1 text-[14.5px] font-semibold">{title}</h2>
        {aside}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

/** Choisir des personnes dans le registre au lieu de taper leur nom. */
function Picker({ label, options, selected, onChange }: { label: string; options: Option[]; selected: string[]; onChange: (ids: string[]) => void }) {
  const [q, setQ] = useState("");
  const results = q.trim().length >= 1 ? options.filter((o) => !selected.includes(o.id) && norm(o.name).includes(norm(q.trim()))).slice(0, 6) : [];
  return (
    <div>
      {selected.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {selected.map((id) => {
            const o = options.find((x) => x.id === id);
            if (!o) return null;
            return (
              <li key={id} className="flex h-8 items-center gap-2 rounded-md border border-line-strong bg-raised pr-1 pl-3 text-[13px]">
                {o.name}
                <button type="button" aria-label={`Retirer ${o.name}`} onClick={() => onChange(selected.filter((s) => s !== id))} className="grid size-6 place-items-center rounded text-text-3 hover:bg-hover hover:text-text">
                  <X aria-hidden className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
        <input
          aria-label={label}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={label}
          className="h-10 w-full rounded-md border border-line bg-raised pr-3 pl-9 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent"
        />
        {results.length > 0 && (
          <ul className="absolute top-[calc(100%+4px)] right-0 left-0 z-10 overflow-hidden rounded-[var(--radius)] border border-line-strong bg-panel py-1 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.7)]">
            {results.map((o) => (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => {
                    onChange([...selected, o.id]);
                    setQ("");
                  }}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-[13.5px] hover:bg-hover"
                >
                  {o.name}
                  <span className="text-[12px] text-text-3">{o.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export type ReportPrefill = {
  id?: string;
  number?: string;
  incidentId?: string;
  incidentTitle?: string;
  title: string;
  citizenIds: string[];
  agentIds: string[];
  charges?: { code: string; count: number }[];
  facts?: string;
  seized?: { item: string; qty: string }[];
};

function Buttons({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <div className="mt-4 space-y-2">
      <button type="submit" name="intent" value="submit" disabled={disabled || pending} className="btn btn-primary h-10 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">
        {pending ? "Un instant…" : "Soumettre le rapport"}
      </button>
      <button type="submit" name="intent" value="draft" disabled={pending} className="btn btn-ghost h-10 w-full justify-center disabled:opacity-50">
        Enregistrer le brouillon
      </button>
    </div>
  );
}

export function ReportForm({
  prefill,
  citizens,
  agents,
  charges,
}: {
  prefill: ReportPrefill;
  citizens: Option[];
  agents: Option[];
  charges: Charge[];
}) {
  const [state, action] = useActionState<ReportState, FormData>(saveReport, {});
  const [title, setTitle] = useState(prefill.title);
  const [people, setPeople] = useState(prefill.citizenIds);
  const [crew, setCrew] = useState(prefill.agentIds);
  const [picked, setPicked] = useState<Record<string, number>>(() => Object.fromEntries((prefill.charges ?? []).map((c) => [c.code, c.count])));
  const [chargeQuery, setChargeQuery] = useState("");
  const [facts, setFacts] = useState(prefill.facts ?? "");
  const [seized, setSeized] = useState<{ item: string; qty: string }[]>(prefill.seized ?? []);
  const factsRef = useRef<HTMLTextAreaElement>(null);

  const chosen = charges.filter((c) => picked[c.code]);
  const totals = useMemo(() => {
    let fine = 0;
    let minutes = 0;
    let worst = -1;
    for (const c of chosen) {
      fine += c.fine * picked[c.code];
      minutes += c.minutes * picked[c.code];
      worst = Math.max(worst, SEVERITY.indexOf(c.category));
    }
    return { fine, minutes, category: worst >= 0 ? SEVERITY[worst] : null };
  }, [chosen, picked]);
  const toDoj = totals.category === "Délit majeur" || totals.category === "Crime";

  const list = charges.filter((c) => !chargeQuery.trim() || norm(`${c.code} ${c.label} ${c.category}`).includes(norm(chargeQuery.trim())));

  function insertBlock(text: string) {
    const el = factsRef.current;
    if (!el) return setFacts((f) => f + text);
    const start = el.selectionStart ?? facts.length;
    const before = facts.slice(0, start);
    const sep = before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
    setFacts(before + sep + text + facts.slice(start));
    requestAnimationFrame(() => el.focus());
  }

  const missing = [!title.trim() && "un titre", !people.length && "un individu", !chosen.length && "un chef d'inculpation", !facts.trim() && "le déroulé"].filter(Boolean) as string[];

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-5">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.015em]">{prefill.number ? `Modifier le rapport ${prefill.number}` : "Nouveau rapport d'arrestation"}</h1>
          {prefill.incidentTitle && (
            <p className="mt-1 text-[13.5px] text-text-2">
              Pré-rempli depuis l&apos;incident <span className="text-text">{prefill.incidentTitle}</span>.
            </p>
          )}
        </div>

        <Section n={1} title="Titre et individus">
          <label className="mb-1.5 block text-[13px] font-medium text-text-2" htmlFor="ra-title">Titre du rapport</label>
          <input
            id="ra-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex. Braquage de la supérette de Grove Street"
            className="mb-5 h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent"
          />
          <p className="mb-1.5 text-[13px] font-medium text-text-2">Individus arrêtés</p>
          <Picker label="Rechercher un citoyen" options={citizens} selected={people} onChange={setPeople} />
        </Section>

        <Section n={2} title="Agents présents">
          <Picker label="Rechercher un agent" options={agents} selected={crew} onChange={setCrew} />
        </Section>

        <Section
          n={3}
          title="Chefs d'inculpation"
          aside={totals.category && <CategoryBadge category={totals.category} />}
        >
          <div className="relative mb-3">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
            <input
              aria-label="Rechercher dans le code pénal"
              value={chargeQuery}
              onChange={(e) => setChargeQuery(e.target.value)}
              placeholder="Rechercher dans le code pénal"
              className="h-10 w-full rounded-md border border-line bg-raised pr-3 pl-9 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent"
            />
          </div>
          <ul className="max-h-[320px] divide-y divide-line overflow-y-auto rounded-[var(--radius)] border border-line">
            {list.map((c) => {
              const n = picked[c.code] ?? 0;
              return (
                <li key={c.code} className={cn("flex items-center gap-3 px-3 py-2", n > 0 && "bg-accent-soft")}>
                  <span className="w-12 shrink-0 font-mono text-[12px] text-text-3">{c.code}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px]">{c.label}</span>
                    {c.note && <span className="block text-[12px] text-text-3">{c.note}</span>}
                  </span>
                  <CategoryBadge category={c.category} />
                  <span className="tabular hidden w-32 text-right text-[12.5px] whitespace-nowrap text-text-3 sm:block">{c.minutes} min · {money(c.fine)}</span>
                  <span className="flex items-center gap-1">
                    {n > 0 && (
                      <>
                        <button type="button" aria-label={`Retirer un ${c.label}`} onClick={() => setPicked((p) => ({ ...p, [c.code]: n - 1 }))} className="grid size-7 place-items-center rounded-md border border-line-strong text-text-2 hover:bg-hover">
                          <Minus aria-hidden className="size-3.5" />
                        </button>
                        <span className="tabular w-5 text-center text-[13px] font-semibold">{n}</span>
                      </>
                    )}
                    <button type="button" aria-label={`Ajouter ${c.label}`} onClick={() => setPicked((p) => ({ ...p, [c.code]: n + 1 }))} className="grid size-7 place-items-center rounded-md border border-line-strong text-text-2 hover:bg-hover">
                      <Plus aria-hidden className="size-3.5" />
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section n={4} title="Déroulé des faits">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-[12.5px] text-text-3">Insérer :</span>
            {BLOCKS.map((b) => (
              <button key={b.label} type="button" onClick={() => insertBlock(b.text)} className="btn btn-ghost h-8 px-3 text-[12.5px]">
                <Plus aria-hidden className="size-3.5" />
                {b.label}
              </button>
            ))}
          </div>
          <textarea
            ref={factsRef}
            aria-label="Déroulé des faits"
            value={facts}
            onChange={(e) => setFacts(e.target.value)}
            placeholder="Racontez l'intervention dans l'ordre : contexte, arrestation, lecture des droits, suites."
            className="min-h-64 w-full resize-y rounded-md border border-line bg-raised px-3 py-2.5 text-[13.5px] leading-relaxed outline-none placeholder:text-text-3 focus:border-accent"
          />
        </Section>

        <Section n={5} title="Objets saisis" aside={<span className="text-[12.5px] text-text-3">Ajoutés au registre des saisies</span>}>
          {seized.length > 0 && (
            <ul className="mb-3 space-y-2">
              {seized.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <input aria-label="Objet" value={s.item} onChange={(e) => setSeized((l) => l.map((x, j) => (j === i ? { ...x, item: e.target.value } : x)))} placeholder="Objet, arme (n° de série) ou drogue" className="h-9 flex-1 rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent" />
                  <input aria-label="Quantité" value={s.qty} onChange={(e) => setSeized((l) => l.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} placeholder="Quantité" className="h-9 w-32 rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent" />
                  <button type="button" aria-label="Retirer cet objet" onClick={() => setSeized((l) => l.filter((_, j) => j !== i))} className="grid size-9 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                    <X aria-hidden className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={() => setSeized((l) => [...l, { item: "", qty: "" }])} className="btn btn-ghost h-9">
            <Plus aria-hidden className="size-4" />
            Ajouter un objet saisi
          </button>
        </Section>
      </div>

      <aside className="xl:sticky xl:top-[calc(var(--topbar-h)+24px)] xl:self-start">
        <div className="rounded-[var(--radius-lg)] border border-line bg-panel p-5">
          <h2 className="text-[14.5px] font-semibold">Récapitulatif</h2>
          <dl className="mt-3 divide-y divide-line text-[13.5px]">
            <div className="flex justify-between py-2.5"><dt className="text-text-3">Individus</dt><dd className="tabular">{people.length}</dd></div>
            <div className="flex justify-between py-2.5"><dt className="text-text-3">Chefs</dt><dd className="tabular">{Object.values(picked).reduce((a, b) => a + b, 0)}</dd></div>
            <div className="flex justify-between py-2.5"><dt className="text-text-3">Amende</dt><dd className="tabular font-semibold">{money(totals.fine)}</dd></div>
            <div className="flex justify-between py-2.5"><dt className="text-text-3">Peine</dt><dd className="tabular font-semibold">{totals.minutes} min</dd></div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-text-3">Qualification</dt>
              <dd>{totals.category ? <CategoryBadge category={totals.category} /> : <span className="text-text-3">—</span>}</dd>
            </div>
          </dl>
          {toDoj && (
            <p className="mt-3 rounded-md bg-doj-soft px-3 py-2.5 text-[13px]">
              <Badge tone="doj" className="mr-1.5">DOJ</Badge>
              Ce rapport sera envoyé au DOJ ({totals.category?.toLowerCase()}).
            </p>
          )}
          {missing.length > 0 && (
            <p className="mt-3 text-[12.5px] text-text-3">Pour soumettre, il manque : {missing.join(", ")}.</p>
          )}
          <form action={action}>
            <input
              type="hidden"
              name="payload"
              value={JSON.stringify({
                id: prefill.id,
                incidentId: prefill.incidentId,
                title,
                citizenIds: people,
                agentIds: crew,
                charges: Object.entries(picked).filter(([, n]) => n > 0).map(([code, count]) => ({ code, count })),
                facts,
                seized,
              })}
            />
            <Buttons disabled={missing.length > 0} />
            <div className="mt-3">
              <FormMessage state={state} />
            </div>
          </form>
        </div>
      </aside>
    </div>
  );
}
