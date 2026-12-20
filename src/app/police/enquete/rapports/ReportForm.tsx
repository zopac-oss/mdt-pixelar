"use client";

import { useActionState, useState } from "react";
import { X } from "lucide-react";
import { PhotoInput } from "@/components/PhotoInput";
import { useFormStatus } from "react-dom";
import { FormMessage, Input, Select, Textarea } from "@/components/form";
import { cn } from "@/lib/cn";
import { MultiPick, type PickItem } from "./Pickers";
import { saveReport } from "./actions";
import { MAX_PHOTOS, citizenRoles, type MetroReport, type ReportType } from "./types";

export type ReportOptions = {
  citizens: PickItem[];
  vehicles: PickItem[];
  weapons: PickItem[];
  agents: PickItem[];
  incidents: PickItem[];
  files: PickItem[];
  groups: PickItem[];
  dogs: PickItem[];
};

function Buttons({ validated }: { validated: boolean }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {!validated && (
        <button type="submit" name="intent" value="draft" disabled={pending} className="btn btn-ghost h-10 disabled:opacity-60">
          Enregistrer le brouillon
        </button>
      )}
      <button type="submit" name="intent" value="submit" disabled={pending} className="btn btn-primary h-10 disabled:opacity-60">
        {pending ? "Un instant…" : validated ? "Enregistrer" : "Soumettre pour validation"}
      </button>
    </div>
  );
}

const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

/** Photos déjà jointes (modification) : on peut en retirer, les autres restent. */
function KeptPhotos({ photos }: { photos: { id: string; data: string }[] }) {
  const [kept, setKept] = useState(photos);
  if (!kept.length) return null;
  return (
    <ul className="mb-3 flex flex-wrap gap-2">
      {kept.map((p) => (
        <li key={p.id} className="relative">
          <input type="hidden" name="keep" value={p.id} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.data} alt="Photo jointe" className="size-20 rounded-md border border-line object-cover" />
          <button type="button" onClick={() => setKept((all) => all.filter((x) => x.id !== p.id))} aria-label="Retirer la photo" className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full border border-line-strong bg-panel text-text-2 hover:text-danger">
            <X aria-hidden className="size-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ReportForm({ type, pole, options, report, preset = {} }: { type: ReportType; pole: string; options: ReportOptions; report?: MetroReport; preset?: { file?: string; incident?: string; group?: string } }) {
  const [state, action] = useActionState(saveReport, {});
  const links = new Set(type.links);
  const one = (items: PickItem[]) => items.map((i) => ({ value: i.id, label: i.sub ? `${i.title} · ${i.sub}` : i.title }));
  return (
    <form action={action} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <input type="hidden" name="id" value={report?.id ?? ""} />
      <input type="hidden" name="pole" value={pole} />
      <input type="hidden" name="type" value={type.id} />

      <section className="card space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
          <Input label="Titre du rapport" name="title" required maxLength={120} defaultValue={report?.title} placeholder={`${type.label} · lieu ou cible`} />
          <Input label="Date des faits" name="date" type="datetime-local" required defaultValue={report?.date ?? nowLocal()} />
        </div>
        <Input label="Lieu" name="place" maxLength={120} defaultValue={report?.place} placeholder="Adresse, quartier, bâtiment…" />
        <div className="grid gap-4 sm:grid-cols-2">
          {type.fields.map((f) => {
            const common = { name: `f_${f.id}`, label: f.label, required: f.required, defaultValue: report?.fields[f.id] ?? "", hint: f.hint };
            const wide = f.kind === "textarea";
            return (
              <div key={f.id} className={cn(wide && "sm:col-span-2")}>
                {f.kind === "textarea" ? (
                  <Textarea {...common} placeholder={f.placeholder} maxLength={8000} />
                ) : f.kind === "select" ? (
                  <Select {...common} options={[...(f.options ?? [])]} allowEmpty={!f.required} />
                ) : f.kind === "dog" ? (
                  <Select {...common} options={options.dogs.map((d) => ({ value: d.title, label: d.sub ? `${d.title} · ${d.sub}` : d.title }))} placeholder={options.dogs.length ? "Choisir le chien…" : "Aucun chien enregistré"} />
                ) : (
                  <Input {...common} type={f.kind === "datetime" ? "datetime-local" : f.kind === "number" ? "number" : "text"} min={f.kind === "number" ? 0 : undefined} placeholder={f.placeholder} maxLength={200} />
                )}
              </div>
            );
          })}
        </div>
        <div className="border-t border-line pt-4">
          <KeptPhotos photos={report?.photos ?? []} />
          <PhotoInput label={`Photos (${MAX_PHOTOS} au plus)`} name="photo" max={MAX_PHOTOS - (report?.photos?.length ?? 0)} side={1280} />
        </div>
      </section>

      <aside className="card space-y-4 self-start p-5">
        <h2 className="text-[14px] font-semibold">Liaisons avec le MDT</h2>
        {links.has("agents") && <MultiPick name="agents" label="Agents présents" items={options.agents} initial={(report?.agentIds ?? []).map((id) => ({ id }))} placeholder="Nom ou matricule…" />}
        {links.has("citizens") && <MultiPick name="citizens" label="Citoyens" items={options.citizens} initial={report?.citizens} roles={citizenRoles(type)} placeholder="Nom du citoyen…" />}
        {links.has("vehicles") && <MultiPick name="vehicles" label="Véhicules" items={options.vehicles} initial={(report?.vehicleIds ?? []).map((id) => ({ id }))} placeholder="Plaque ou modèle…" />}
        {links.has("weapons") && <MultiPick name="weapons" label="Armes" items={options.weapons} initial={(report?.weaponIds ?? []).map((id) => ({ id }))} placeholder="Numéro de série ou modèle…" />}
        {links.has("incident") && <Select label="Incident lié" name="incident" options={one(options.incidents)} allowEmpty placeholder="Aucun" defaultValue={report?.incidentId ?? preset.incident ?? ""} />}
        {links.has("file") && <Select label="Dossier d'enquête" name="file" options={one(options.files)} allowEmpty placeholder="Aucun" defaultValue={report?.fileId ?? preset.file ?? ""} />}
        {links.has("group") && <Select label="Groupuscule" name="group" options={one(options.groups)} allowEmpty placeholder="Aucun" defaultValue={report?.groupId ?? preset.group ?? ""} />}
      </aside>

      <div className="space-y-3 lg:col-span-2">
        {state.error && <FormMessage state={state} />}
        <Buttons validated={report?.status === "Validé"} />
      </div>
    </form>
  );
}
