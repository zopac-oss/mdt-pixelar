"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Camera, Crosshair, FileText, Images, Minus, PackageOpen, Plus, Scale, Search, Users, X } from "lucide-react";
import type { Charge, ChargeCategory } from "@/lib/data/types";
import { Badge, CategoryBadge, Panel } from "@/components/ui";
import { FormMessage, Select } from "@/components/form";
import { saveReport, type ReportState } from "../actions";
import { addReportPhoto } from "../photo-actions";
import { shrinkPhoto } from "@/app/police/citizens/photo";
import { imagesOf, usePhotoPaste } from "@/components/photo-paste";
import { WEAPON_TYPES, type SeizedWeapon } from "@/lib/data/weapon-types";
import { DEFAULT_TEMPLATE_ID, linkIncident, matchesTemplate, type ReportTemplate } from "./ra-template";
import { chargeRef } from "@/lib/data/penal-code";
import { cn } from "@/lib/cn";

type Option = { id: string; name: string; detail?: string };

const SEVERITY: ChargeCategory[] = ["Contravention", "Délit mineur", "Délit majeur", "Crime"];
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const money = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} $`;

/** Mêmes onglets que la fiche du rapport (sans l'historique, qui n'existe qu'après l'envoi). */
const TABS = [
  ["intervenants", "Agents et individus", Users],
  ["photos", "Photos", Images],
  ["rapport", "Rapport et chefs", FileText],
  ["saisies", "Objets saisis", PackageOpen],
  ["doj", "Peine et DOJ Division", Scale],
] as const;
type Tab = (typeof TABS)[number][0];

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

/** Affectation Justice (tout agent qui rédige ou modifie le rapport) : choix possibles et valeurs actuelles. */
export type DojChoices = {
  prosecutors: Option[];
  judges: Option[];
  lawyers: Option[];
  current: { prosecutor?: string; judge?: string; lawyer?: string };
};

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
  seized?: { item: string; qty: string; category?: "Drogue" | "Argent" | "Objet" }[];
  weapons?: SeizedWeapon[];
};

type IncidentOption = { id: string; title: string; location: string };

/** Photos d'une arme ou d'un objet saisi, choisies avant l'enregistrement. */
function RowPhotos({ label, shots, onChange }: { label: string; shots: string[]; onChange: (s: string[]) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const take = async (files: File[]) => {
    const images = imagesOf(files).slice(0, 6);
    if (!images.length) return;
    setBusy(true);
    const added: string[] = [];
    for (const f of images) {
      try {
        added.push(await shrinkPhoto(f, 1280, 0.8));
      } catch {}
    }
    setBusy(false);
    onChange([...shots, ...added].slice(0, 6));
  };
  return (
    <span className="flex items-center gap-1.5">
      {shots.map((src, i) => (
        <span key={i} className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={`${label}, photo ${i + 1}`} className="size-9 rounded-md border border-line object-cover" />
          <button type="button" aria-label={`Retirer la photo ${i + 1} (${label})`} onClick={() => onChange(shots.filter((_, j) => j !== i))} className="absolute -top-1.5 -right-1.5 grid size-4.5 place-items-center rounded-full border border-line-strong bg-panel text-text-2 hover:text-text">
            <X aria-hidden className="size-3" />
          </button>
        </span>
      ))}
      <button type="button" onClick={() => file.current?.click()} aria-label={`Ajouter une photo (${label})`} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line px-2.5 text-[12.5px] text-text-2 hover:bg-hover hover:text-text">
        <Camera aria-hidden className="size-4" />
        {busy ? "…" : shots.length ? "+" : "Photo"}
      </button>
      <input
        ref={file}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          void take([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
    </span>
  );
}

/** Retire la ligne i des photos par ligne (« weapon:2 ») et décale les suivantes. */
function dropRow(map: Record<string, string[]>, prefix: string, i: number) {
  const out: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(map)) {
    const [p, n] = k.split(":");
    const idx = Number(n);
    if (p !== prefix) out[k] = v;
    else if (idx < i) out[k] = v;
    else if (idx > i) out[`${p}:${idx - 1}`] = v;
  }
  return out;
}

/** Photos du rapport choisies avant l'enregistrement : clic, glisser-déposer ou Ctrl+V. */
function PendingPhotos({ shots, onChange }: { shots: string[]; onChange: React.Dispatch<React.SetStateAction<string[]>> }) {
  const box = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string>();

  const take = async (files: File[]) => {
    const images = imagesOf(files).slice(0, 20);
    if (!images.length) return setError("Aucune image dans la sélection.");
    const added: string[] = [];
    for (const f of images) {
      try {
        added.push(await shrinkPhoto(f, 1280, 0.8));
      } catch {
        return setError("Une image est illisible.");
      }
    }
    setError(undefined);
    onChange((prev) => [...prev, ...added].slice(0, 20));
  };
  usePhotoPaste(box, (f) => void take(f));

  return (
    <div className="space-y-4 px-5 pb-5">
      <div
        ref={box}
        role="button"
        tabIndex={0}
        aria-label="Ajouter des photos"
        data-photo-zone
        onClick={() => file.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), file.current?.click())}
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void take([...e.dataTransfer.files]);
        }}
        className={cn(
          "grid cursor-pointer place-items-center rounded-[var(--radius)] border border-dashed border-line-strong px-4 text-center transition-colors hover:bg-hover",
          shots.length ? "py-5" : "py-10",
          over && "border-accent bg-accent-soft",
        )}
      >
        <div>
          <p className="text-[13.5px] text-text-2">{shots.length ? "Ajouter des photos" : "Aucune photo"}</p>
          <p className="mt-1 text-[12px] text-text-3">Choisir des fichiers, glisser ou Ctrl+V</p>
        </div>
        <input
          ref={file}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            void take([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>
      {error && <p className="text-[12.5px] text-danger">{error}</p>}
      {shots.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2.5">
          {shots.map((src, i) => (
            <li key={i} className="relative overflow-hidden rounded-lg border border-line bg-raised">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
              <button type="button" aria-label={`Retirer la photo ${i + 1}`} onClick={() => onChange((prev) => prev.filter((_, j) => j !== i))} className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-md bg-bg/80 text-text-2 hover:text-text">
                <X aria-hidden className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {shots.length > 0 && <p className="text-[12px] text-text-3">Les photos sont envoyées avec le rapport, au brouillon ou à la soumission.</p>}
    </div>
  );
}

/** Bouton Oui / Non. */
function YesNo({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <span role="group" aria-label={label} className="inline-flex gap-1">
      {[true, false].map((v) => (
        <button
          key={String(v)}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "h-8 rounded-md border px-3 text-[13px] font-medium transition-colors duration-150",
            value === v ? (v ? "border-accent bg-accent-soft text-accent" : "border-line-strong bg-raised text-text") : "border-line text-text-3 hover:text-text",
          )}
        >
          {v ? "Oui" : "Non"}
        </button>
      ))}
    </span>
  );
}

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
  incidents,
  drugs = [],
  doj,
  templates,
}: {
  prefill: ReportPrefill;
  citizens: Option[];
  agents: Option[];
  charges: Charge[];
  incidents: IncidentOption[];
  /** Noms de la page Drogues, proposés dans les objets saisis. */
  drugs?: string[];
  /** Choix du procureur, du juge et de l'avocat (création et modification). */
  doj?: DojChoices;
  /** Templates du corps du rapport (Supervision, « Builders Templates RA »). */
  templates: ReportTemplate[];
}) {
  const router = useRouter();
  const [dojPick, setDojPick] = useState(doj?.current ?? {});
  const [shots, setShots] = useState<string[]>([]);
  const [rowShots, setRowShots] = useState<Record<string, string[]>>({});
  const setRow = (key: string, list: string[]) => setRowShots((m) => ({ ...m, [key]: list }));

  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [templateQuery, setTemplateQuery] = useState("");
  /** Template dont le choix remplacerait un texte déjà écrit : attend un second clic. */
  const [replacing, setReplacing] = useState<string>();
  const templateMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!templateMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!templateMenuRef.current?.contains(e.target as Node)) setTemplateMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTemplateMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [templateMenuOpen]);

  const [state, action] = useActionState<ReportState, FormData>(async (prev, fd) => {
    const sent = (() => {
      try {
        const p = JSON.parse(String(fd.get("payload") ?? "{}")) as { weapons?: unknown[]; seized?: unknown[] };
        return { weapons: p.weapons?.length ?? 0, seized: p.seized?.length ?? 0 };
      } catch {
        return { weapons: 0, seized: 0 };
      }
    })();
    const uploads = [
      ...shots.map((src) => ({ target: "general", src })),
      ...Object.entries(rowShots).flatMap(([target, list]) => {
        const [p, n] = target.split(":");
        const keep = Number(n) < (p === "weapon" ? sent.weapons : sent.seized);
        return keep ? list.map((src) => ({ target, src })) : [];
      }),
    ];
    if (!uploads.length) return saveReport(prev, fd);
    fd.set("stay", "1");
    const res = await saveReport(prev, fd);
    if (res.error || !res.id) return res;
    for (const { target, src } of uploads) {
      const p = new FormData();
      p.set("id", res.id);
      p.set("target", target);
      p.set("src", src);
      const r = await addReportPhoto(p);
      if (r.error) {
        router.push(`/police/registry/arrest-reports/${res.id}?vue=photos`);
        return { error: `Rapport enregistré, mais une photo n'a pas pu être envoyée : ${r.error}` };
      }
    }
    router.push(`/police/registry/arrest-reports/${res.id}`);
    return {};
  }, {});

  const [title, setTitle] = useState(prefill.title);
  const [people, setPeople] = useState(prefill.citizenIds);
  const [crew, setCrew] = useState(prefill.agentIds);
  const [picked, setPicked] = useState<Record<string, number>>(() => Object.fromEntries((prefill.charges ?? []).map((c) => [c.code, c.count])));
  const [chargeQuery, setChargeQuery] = useState("");
  const linkable = useMemo(() => {
    const list = [...incidents];
    if (prefill.incidentId && prefill.incidentTitle && !list.some((i) => i.id === prefill.incidentId))
      list.unshift({ id: prefill.incidentId, title: prefill.incidentTitle, location: "" });
    return list;
  }, [incidents, prefill.incidentId, prefill.incidentTitle]);
  const [incidentId, setIncidentId] = useState(prefill.incidentId ?? "");
  /** Texte d'une template, avec l'incident actif relié s'il y en a un. */
  const templateText = (tpl: ReportTemplate | undefined, incident: string) => {
    const inc = linkable.find((i) => i.id === incident);
    return !tpl ? "" : inc ? linkIncident(tpl.body, inc) : tpl.body;
  };
  const [templateId, setTemplateId] = useState(prefill.facts ? undefined : DEFAULT_TEMPLATE_ID);
  const template = templates.find((t) => t.id === templateId);
  /** Texte posé par la template : s'il n'a pas bougé, on peut le remplacer sans rien perdre. */
  const [untouched, setUntouched] = useState(() => (prefill.facts ? "" : templateText(template, prefill.incidentId ?? "")));
  const [facts, setFacts] = useState(prefill.facts || untouched);
  const [nothing, setNothing] = useState(false);
  const [tab, setTab] = useState<Tab>("intervenants");
  const [seized, setSeized] = useState<{ item: string; qty: string; category?: "Drogue" | "Argent" | "Objet" }[]>(prefill.seized ?? []);
  const [weapons, setWeapons] = useState<SeizedWeapon[]>(prefill.weapons ?? []);
  const [armed, setArmed] = useState((prefill.weapons ?? []).length > 0);

  const setWeapon = (i: number, patch: Partial<SeizedWeapon>) => setWeapons((l) => l.map((w, j) => (j === i ? { ...w, ...patch } : w)));
  const newWeapon = (): SeizedWeapon => ({ type: "", serial: "", used: false });

  function pickIncident(id: string) {
    setIncidentId(id);
    const inc = linkable.find((i) => i.id === id) ?? null;
    setFacts((f) => linkIncident(f, inc));
    setUntouched((f) => linkIncident(f, inc));
  }

  function applyTemplate(tpl: ReportTemplate) {
    if (facts.trim() && facts !== untouched && replacing !== tpl.id) return setReplacing(tpl.id);
    const body = templateText(tpl, incidentId);
    setFacts(body);
    setUntouched(body);
    setTemplateId(tpl.id);
    setTemplateMenuOpen(false);
  }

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

  const list = charges.filter((c) => !chargeQuery.trim() || norm(`${chargeRef(c)} ${c.label} ${c.category}`).includes(norm(chargeQuery.trim())));

  const missing = [!title.trim() && "un titre", !people.length && "un individu", !chosen.length && "un chef d'inculpation", !facts.trim() && "le rapport", armed && weapons.some((w) => !w.type) && "le type de chaque arme"].filter(Boolean) as string[];

  return (
    <>
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.015em]">{prefill.number ? `Modifier le rapport ${prefill.number}` : "Nouveau rapport d'arrestation"}</h1>
        {prefill.incidentTitle && (
          <p className="mt-1 text-[13.5px] text-text-2">
            Pré-rempli depuis l&apos;incident <span className="text-text">{prefill.incidentTitle}</span>.
          </p>
        )}
      </div>

      <nav aria-label="Parties du rapport" className="mt-5 flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-panel p-1 [scrollbar-width:none] sm:w-fit sm:flex-wrap sm:rounded-[20px]">
        {TABS.map(([key, label, Icon]) => {
          const count = key === "intervenants" ? people.length + crew.length : key === "rapport" ? chosen.length : key === "saisies" ? (armed ? weapons.length : 0) + seized.length : key === "photos" ? shots.length + Object.values(rowShots).reduce((n, l) => n + l.length, 0) : 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              aria-current={tab === key ? "page" : undefined}
              className={cn(
                "flex h-8 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] transition-colors duration-150",
                tab === key ? "bg-raised font-medium text-text shadow-[inset_0_0_0_1px_var(--line-strong)]" : "text-text-2 hover:text-text",
              )}
            >
              <Icon aria-hidden className="size-3.5" />
              {label}
              {!!count && <span className="tabular text-[11.5px] text-text-3">{count}</span>}
            </button>
          );
        })}
      </nav>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <div hidden={tab !== "intervenants"} className="space-y-5">
            <Panel title="Intervention">
              <div className="px-5 pb-5">
                <label className="mb-1.5 block text-[13px] font-medium text-text-2" htmlFor="ra-title">Titre du rapport</label>
                <input
                  id="ra-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex. Braquage de la supérette de Grove Street"
                  className="mb-5 h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent"
                />
                <label className="mb-1.5 block text-[13px] font-medium text-text-2" htmlFor="ra-incident">Incident actif lié</label>
                <select
                  id="ra-incident"
                  value={incidentId}
                  onChange={(e) => pickIncident(e.target.value)}
                  className="h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent"
                >
                  <option value="">Aucun incident actif</option>
                  {linkable.map((i) => (
                    <option key={i.id} value={i.id}>{i.title}{i.location ? ` · ${i.location}` : ""}</option>
                  ))}
                </select>
                <p className="mt-1.5 text-[12px] text-text-3">L&apos;incident choisi s&apos;écrit dans le corps du rapport.</p>
              </div>
            </Panel>
            <div className="grid gap-5 lg:grid-cols-2">
              <Panel title="Individus">
                <div className="px-5 pb-5">
                  <Picker label="Rechercher un citoyen" options={citizens} selected={people} onChange={setPeople} />
                </div>
              </Panel>
              <Panel title="Agents présents">
                <div className="px-5 pb-5">
                  <Picker label="Rechercher un agent" options={agents} selected={crew} onChange={setCrew} />
                </div>
              </Panel>
            </div>
          </div>

          <div hidden={tab !== "photos"}>
            <Panel title="Photos du rapport" icon={Images}>
              <PendingPhotos shots={shots} onChange={setShots} />
            </Panel>
          </div>

          <div hidden={tab !== "rapport"} className="space-y-5">
            <Panel
              title="Rapport"
              action={
                <div ref={templateMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setTemplateMenuOpen((prev) => !prev);
                      setTemplateQuery("");
                      setReplacing(undefined);
                    }}
                    aria-expanded={templateMenuOpen}
                    className="inline-flex items-center h-9 max-w-[320px] gap-1.5 rounded-md border border-line bg-raised px-3 text-[12.5px] text-text-2 hover:border-accent hover:text-text"
                  >
                    <span className="truncate">{template ? `Template : ${template.label}` : "Choisir une template"}</span>
                    <span aria-hidden="true">▾</span>
                  </button>

                  {templateMenuOpen && (
                    <div className="absolute right-0 z-30 mt-1.5 w-80 max-w-[calc(100vw-4rem)] rounded-md border border-line-strong bg-panel p-1.5 shadow-lg">
                      <input
                        aria-label="Rechercher une template"
                        value={templateQuery}
                        onChange={(e) => setTemplateQuery(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                        placeholder="Nom ou situation"
                        className="mb-1.5 h-10 w-full rounded-md border border-line bg-raised px-3 text-[13px] outline-none placeholder:text-text-3 focus:border-accent"
                      />
                      <ul className="max-h-[300px] overflow-y-auto">
                        {templates.filter((t) => matchesTemplate(t, templateQuery)).map((tpl) => (
                          <li key={tpl.id}>
                            <button
                              type="button"
                              aria-current={tpl.id === templateId ? "true" : undefined}
                              onClick={() => applyTemplate(tpl)}
                              className={cn("w-full rounded-md px-3 py-2.5 text-left hover:bg-hover", tpl.id === templateId && "bg-accent-soft")}
                            >
                              <span className="block text-[13px] text-text [overflow-wrap:anywhere]">{tpl.label}</span>
                              {replacing === tpl.id ? (
                                <span className="mt-0.5 block text-[12px] text-warn">Le texte déjà écrit sera remplacé. Cliquez encore pour confirmer.</span>
                              ) : (
                                tpl.situation && <span className="mt-0.5 block text-[12px] text-text-3 [overflow-wrap:anywhere]">{tpl.situation}</span>
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              }
            >
              <div className="px-5 pb-5">
                <textarea
                  aria-label="Rapport"
                  value={facts}
                  onChange={(e) => setFacts(e.target.value)}
                  spellCheck
                  className="min-h-[560px] w-full resize-y rounded-md border border-line bg-raised px-3 py-2.5 font-mono text-[13px] leading-relaxed outline-none placeholder:text-text-3 focus:border-accent"
                />
                <p className="mt-1.5 text-[12px] text-text-3">Remplacez chaque champ entre crochets [ ]. Supprimez les parties qui ne servent pas (ex. course-poursuite).</p>
              </div>
            </Panel>

            <Panel title="Chefs d'inculpation" action={totals.category && <CategoryBadge category={totals.category} />}>
              {chosen.length > 0 && (
                <div className="@container/stack"><table className="@max-[520px]/stack:stacked w-full text-left text-[13.5px]">
                  <thead>
                    <tr className="border-b border-line text-[12.5px] text-text-3">
                      <th scope="col" className="py-2.5 pl-5 font-medium">Chef</th>
                      <th scope="col" className="py-2.5 font-medium">Catégorie</th>
                      <th scope="col" className="py-2.5 text-right font-medium">Amende</th>
                      <th scope="col" className="py-2.5 pr-5 text-right font-medium">Peine</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {chosen.map((c) => (
                      <tr key={c.code}>
                        <td className="py-3 pl-5">
                          {picked[c.code] > 1 && <span className="text-text-3">{picked[c.code]} × </span>}
                          {c.label}
                        </td>
                        <td data-label="Catégorie" className="py-3"><CategoryBadge category={c.category} /></td>
                        <td data-label="Amende" className="tabular py-3 text-right text-text-2">{money(c.fine * picked[c.code])}</td>
                        <td data-label="Peine" className="tabular py-3 pr-5 text-right text-text-2">{c.minutes * picked[c.code]} min</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-line-strong font-semibold">
                      <td className="py-3 pl-5" colSpan={2}>Total</td>
                      <td className="tabular py-3 text-right">{money(totals.fine)}</td>
                      <td className="tabular py-3 pr-5 text-right">{totals.minutes} min</td>
                    </tr>
                  </tfoot>
                </table></div>
              )}
              <div className={cn("px-5 pb-5", chosen.length > 0 && "border-t border-line pt-4")}>
                <p className="mb-2 text-[13px] font-medium text-text-2">{chosen.length ? "Ajouter un chef d'inculpation" : "Choisir les chefs d'inculpation"}</p>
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
                        <span className="w-16 shrink-0 font-mono text-[12px] text-text-3">{chargeRef(c)}</span>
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
              </div>
            </Panel>
          </div>

          <div hidden={tab !== "saisies"} className="space-y-5">
            <Panel title="Armes saisies" icon={Crosshair} action={<span className="text-[12.5px] text-text-3">Vont dans le registre des armes</span>}>
              <div className="px-5 pb-5">
                <div className="mb-3 flex items-center gap-3">
                  <span className="text-[13px] text-text-2">Arme(s) saisie(s)</span>
                  <YesNo
                    label="Arme(s) saisie(s)"
                    value={armed}
                    onChange={(v) => {
                      setArmed(v);
                      setWeapons(v ? (weapons.length ? weapons : [newWeapon()]) : []);
                    }}
                  />
                </div>
                {armed && (
                  <div className="mb-5">
                    <ul className="space-y-2">
                      {weapons.map((w, i) => (
                        <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[var(--radius)] border border-line bg-raised/50 px-3 py-2">
                          <span className="tabular w-5 text-[13px] font-semibold text-accent">{i + 1}.</span>
                          <select
                            aria-label={`Type de l'arme ${i + 1}`}
                            value={w.type}
                            onChange={(e) => setWeapon(i, { type: e.target.value })}
                            className="h-9 min-w-[220px] flex-1 rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent"
                          >
                            <option value="">- Type d&apos;arme -</option>
                            {WEAPON_TYPES.map((t) => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                          <label className="flex items-center gap-2 text-[13px] text-text-2">
                            N° série :
                            <input value={w.serial} onChange={(e) => setWeapon(i, { serial: e.target.value })} placeholder="Ex: 123456" className="h-9 w-32 rounded-md border border-line bg-raised px-3 font-mono text-[13px] outline-none placeholder:text-text-3 focus:border-accent" />
                          </label>
                          <span className="flex items-center gap-2 text-[13px] text-text-2">
                            Utilisée :
                            <YesNo label={`Arme ${i + 1} utilisée`} value={w.used} onChange={(v) => setWeapon(i, { used: v })} />
                          </span>
                          <RowPhotos label={`arme ${i + 1}`} shots={rowShots[`weapon:${i}`] ?? []} onChange={(l) => setRow(`weapon:${i}`, l)} />
                          <button type="button" aria-label={`Retirer l'arme ${i + 1}`} onClick={() => { if (weapons.length > 1) { setWeapons((l) => l.filter((_, j) => j !== i)); setRowShots((m) => dropRow(m, "weapon", i)); } }} className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                            <X aria-hidden className="size-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    <button type="button" onClick={() => setWeapons((l) => [...l, newWeapon()])} className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-accent hover:underline">
                      <Plus aria-hidden className="size-4" />
                      Ajouter une arme
                    </button>
                  </div>
                )}
              </div>
            </Panel>

            <Panel
              title="Autres objets saisis"
              icon={PackageOpen}
              action={
                <label className="flex items-center gap-2 text-[13px] text-text-2">
                  <input
                    type="checkbox"
                    checked={nothing}
                    onChange={(e) => {
                      setNothing(e.target.checked);
                      if (e.target.checked) setSeized([]);
                    }}
                    className="accent-[var(--accent)]"
                  />
                  Rien à saisir
                </label>
              }
            >
              <div className="px-5 pb-5">
                {!nothing && seized.length > 0 && (
                  <ul className="mb-3 space-y-2">
                    {seized.map((s, i) => (
                      <li key={i} className="flex flex-wrap gap-2">
                        <select
                          aria-label="Catégorie"
                          value={s.category ?? "Objet"}
                          onChange={(e) => setSeized((l) => l.map((x, j) => (j === i ? { ...x, category: e.target.value as "Drogue" | "Argent" | "Objet" } : x)))}
                          className="h-9 rounded-md border border-line bg-raised px-2 text-[13.5px] outline-none focus:border-accent"
                        >
                          <option>Drogue</option>
                          <option>Argent</option>
                          <option>Objet</option>
                        </select>
                        <input aria-label="Objet" list={s.category === "Drogue" ? "seized-drugs" : undefined} value={s.item} onChange={(e) => setSeized((l) => l.map((x, j) => (j === i ? { ...x, item: e.target.value } : x)))} placeholder={s.category === "Drogue" ? "Nom de la drogue" : s.category === "Argent" ? "Ex. Argent sale" : "Objet saisi"} className="h-9 min-w-[180px] flex-1 rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent" />
                        <input aria-label="Quantité" value={s.qty} onChange={(e) => setSeized((l) => l.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} placeholder="Quantité" className="h-9 w-32 rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent" />
                        <RowPhotos label={s.item || `objet ${i + 1}`} shots={rowShots[`seized:${i}`] ?? []} onChange={(l) => setRow(`seized:${i}`, l)} />
                        <button type="button" aria-label="Retirer cet objet" onClick={() => { setSeized((l) => l.filter((_, j) => j !== i)); setRowShots((m) => dropRow(m, "seized", i)); }} className="grid size-9 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                          <X aria-hidden className="size-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <datalist id="seized-drugs">
                  {drugs.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
                {!nothing && (
                  <button type="button" onClick={() => setSeized((l) => [...l, { item: "", qty: "", category: "Objet" }])} className="btn btn-ghost h-9">
                    <Plus aria-hidden className="size-4" />
                    Ajouter un objet saisi
                  </button>
                )}
              </div>
            </Panel>
          </div>

          <div hidden={tab !== "doj"}>
            <Panel title="Peine" icon={Scale} action={totals.category && <CategoryBadge category={totals.category} />}>
              <div className="grid gap-px bg-line sm:grid-cols-2">
                <div className="bg-panel px-5 py-4">
                  <p className="text-[12.5px] text-text-3">Calculée par le code pénal</p>
                  <p className="tabular mt-0.5 text-[26px] leading-tight font-semibold tracking-[-0.02em]">{money(totals.fine)}</p>
                  <p className="tabular mt-1 text-[13.5px] text-text-2">{totals.minutes} min de cellule</p>
                </div>
                <div className="bg-panel px-5 py-4">
                  <p className="text-[12.5px] text-text-3">Fixée par la DOJ Division</p>
                  <p className="mt-1.5 text-[13.5px] text-text-2">
                    {toDoj ? "Le rapport sera transmis à la DOJ Division à la validation." : "Pas de passage devant la DOJ Division : la peine du code pénal s'applique."}
                  </p>
                </div>
              </div>
            </Panel>
            {doj && (
              <Panel title="Affectation Justice" className="mt-5">
                <div className="grid gap-4 p-5 sm:grid-cols-3">
                  {(
                    [
                      ["prosecutor", "Procureur", doj.prosecutors],
                      ["judge", "Juge", doj.judges],
                      ["lawyer", "Avocat", doj.lawyers],
                    ] as const
                  ).map(([key, label, people]) => (
                    <Select
                      key={key}
                      label={label}
                      allowEmpty
                      placeholder="Aucun"
                      value={dojPick[key] ?? ""}
                      onChange={(e) => setDojPick((p) => ({ ...p, [key]: e.target.value || undefined }))}
                      options={people.map((a) => ({ value: a.id, label: a.name }))}
                    />
                  ))}
                </div>
                <p className="px-5 pb-4 text-[12.5px] text-text-3">Enregistré avec le rapport. Chaque personne nouvellement désignée est prévenue.</p>
              </Panel>
            )}
          </div>
        </div>

        <aside className="xl:sticky xl:top-[calc(var(--topbar-h)+24px)] xl:self-start">
          <div className="card p-5">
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
                <Badge tone="doj" className="mr-1.5">DOJ Division</Badge>
                Ce rapport sera validé par la DOJ Division, puis transmis à la Justice pour être jugé ({totals.category?.toLowerCase()}).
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
                  incidentId: incidentId || undefined,
                  title,
                  citizenIds: people,
                  agentIds: crew,
                  charges: Object.entries(picked).filter(([, n]) => n > 0).map(([code, count]) => ({ code, count })),
                  facts,
                  seized,
                  weapons: armed ? weapons : [],
                  ...(doj ? { doj: dojPick } : {}),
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
    </>
  );
}