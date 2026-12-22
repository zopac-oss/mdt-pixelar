"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";

const noop = () => () => {};
import Link from "next/link";
import { ArrowUpRight, Check, Copy, Globe, Plus, Search } from "lucide-react";
import { Checkbox, FormMessage, Select, SubmitButton } from "@/components/form";
import { Badge } from "@/components/ui";
import { Modal, ModalActions } from "@/components/Modal";
import { CitizenCombo } from "@/components/CitizenCombo";
import { RichEditor } from "@/components/RichEditor";
import { addFileDocument, addFileMember, createFile, dispatchFile, linkFileItem, makePublicLink, setFileAccess, type FileState } from "./actions";
import { FILE_PRIORITIES } from "@/lib/data/types";
import { area, field, lbl } from "../GroupForms";

type Option = { id: string; name: string };

/** Bouton « Nouveau dossier » : fenêtre « Nouveau dossier libre ». */
export function NewFileForm() {
  return (
    <Modal title="Nouveau dossier libre" trigger={<><Plus aria-hidden className="size-4" /> Nouveau dossier</>}>
      {(close) => <NewFileFields close={close} />}
    </Modal>
  );
}
function NewFileFields({ close }: { close: () => void }) {
  const [state, action] = useActionState<FileState, FormData>(createFile, {});
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className={lbl}>Titre</span>
        <input name="name" required placeholder="Ex: Trafic nord, surveillance docks..." className={field} />
      </label>
      <label className="block">
        <span className={lbl}>Description</span>
        <textarea name="summary" placeholder="Contexte, piste principale, zone..." className={area} />
      </label>
      <label className="flex items-center gap-3">
        <span className={lbl + " mb-0"}>Couleur</span>
        <input type="color" name="color" defaultValue="#f59e0b" className="h-9 w-14 cursor-pointer rounded-md border border-line bg-raised p-1" />
      </label>
      <FormMessage state={state} />
      <ModalActions onCancel={close}>
        <SubmitButton>Créer</SubmitButton>
      </ModalActions>
    </form>
  );
}

/** « Rechercher un citoyen à ajouter... » : le choix ajoute directement le membre. */
export function MemberSearch({ file, citizens }: { file: string; citizens: Option[] }) {
  const [state, action] = useActionState<FileState, FormData>(addFileMember, {});
  const form = useRef<HTMLFormElement>(null);
  const pick = useRef<HTMLInputElement>(null);
  return (
    <form ref={form} action={action}>
      <input type="hidden" name="file" value={file} />
      <input ref={pick} type="hidden" name="citizen" />
      <CitizenCombo
        label="Ajouter un membre"
        hideLabel
        name="_"
        citizens={citizens}
        placeholder="Rechercher un citoyen à ajouter..."
        onPick={(c) => {
          if (pick.current) pick.current.value = c.id;
          form.current?.requestSubmit();
        }}
      />
      {state.error && <p className="mt-2 text-[12.5px] text-danger">{state.error}</p>}
    </form>
  );
}

/** « Nouveau document » : titre, catégorie et éditeur de texte riche. */
export function DocumentForm({ file, fileName }: { file: string; fileName: string }) {
  return (
    <Modal title="Nouveau document" subtitle={`Dossier : ${fileName}`} width={860} trigger={<><Plus aria-hidden className="size-4" /> Nouveau document</>}>
      {(close) => <DocumentFields file={file} close={close} />}
    </Modal>
  );
}
function DocumentFields({ file, close }: { file: string; close: () => void }) {
  const [state, action] = useActionState<FileState, FormData>(addFileDocument, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      ref.current?.reset();
      close();
    }
  }, [state, close]);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <input type="hidden" name="file" value={file} />
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_240px]">
        <label>
          <span className={lbl}>Titre</span>
          <input name="title" required placeholder="Nom du document…" className={field} />
        </label>
        <label>
          <span className={lbl}>Catégorie</span>
          <input name="category" defaultValue="Document libre" className={field} />
        </label>
      </div>
      <RichEditor name="html" placeholder="Rédigez le document HTML du dossier..." />
      <FormMessage state={state} />
      <ModalActions onCancel={close}>
        <SubmitButton>Créer le document</SubmitButton>
      </ModalActions>
    </form>
  );
}

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

type LinkKind = "incident" | "statement" | "vehicle" | "weapon" | "plate";
/** `what` remplace celui de la liste ; `badge` et `href` : dossier du véhicule tenu par la Traffic Division. */
type LinkItem = { id: string; title: string; sub?: string; what?: LinkKind; badge?: string; href?: string };

/** Plaque tapée avec des espaces ou des tirets : « 12 abc-345 » trouve 12ABC345. */
const compact = (s: string) => norm(s).replace(/[\s-]/g, "");

/** Liste filtrable (incidents, interrogatoires, véhicules, armes), avec + pour lier chaque ligne. */
export function LinkPicker({ file, what, items, placeholder, empty }: { file: string; what: LinkKind; items: LinkItem[]; placeholder: string; empty: string }) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return items;
    const start = compact(q);
    const starts = (i: LinkItem) => !!start && compact(i.title).startsWith(start);
    const found = items.filter((i) => starts(i) || words.every((w) => norm(`${i.title} ${i.sub ?? ""} ${i.badge ?? ""}`).includes(w)));
    // Ce qui commence par la saisie (début de plaque, numéro de série) passe devant
    return found.sort((a, b) => Number(starts(b)) - Number(starts(a)));
  }, [q, items]);
  return (
    <div className="rounded-[var(--radius)] border border-line">
      <div className="relative border-b border-line">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="h-10 w-full bg-transparent pr-3 pl-9 text-[13.5px] outline-none placeholder:text-text-3" />
      </div>
      <ul className="scroll-thin max-h-56 divide-y divide-line overflow-y-auto">
        {shown.length ? (
          shown.map((i) => (
            <li key={i.id} className="flex items-center gap-3 px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px]">{i.title}</p>
                {i.sub && <p className="truncate text-[12px] text-text-3">{i.sub}</p>}
              </div>
              {i.badge && <Badge tone="warn">{i.badge}</Badge>}
              {i.href && (
                <Link href={i.href} aria-label={`Ouvrir le dossier de ${i.title}`} title="Ouvrir le dossier du véhicule" className="grid size-9 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                  <ArrowUpRight aria-hidden className="size-4" />
                </Link>
              )}
              <form action={linkFileItem}>
                <input type="hidden" name="file" value={file} />
                <input type="hidden" name="what" value={i.what ?? what} />
                <input type="hidden" name="item" value={i.id} />
                <button type="submit" aria-label={`Lier ${i.title}`} title="Lier au dossier" className="grid size-9 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-accent-ink">
                  <Plus aria-hidden className="size-4" />
                </button>
              </form>
            </li>
          ))
        ) : (
          <li className="px-3 py-3 text-[12.5px] text-text-3">{empty}</li>
        )}
      </ul>
    </div>
  );
}

/** Copie un texte (titre d'incident, lien). */
export function CopyButton({ value, label = "Copier" }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text"
    >
      {done ? <Check aria-hidden className="size-3.5 text-ok" /> : <Copy aria-hidden className="size-3.5" />}
    </button>
  );
}

/** « Générer un lien public » : crée le lien de lecture seule puis le copie. */
export function PublicLinkButton({ file, token }: { file: string; token?: string }) {
  const [link, setLink] = useState(token ? `/p/dossier/${token}` : "");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  // L'adresse complète n'est connue que dans le navigateur (évite l'écart avec le rendu serveur)
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const full = link ? origin + link : link;
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await makePublicLink(file);
            if (res.error || !res.token) return setError(res.error ?? "Lien impossible.");
            const url = `${window.location.origin}/p/dossier/${res.token}`;
            setLink(`/p/dossier/${res.token}`);
            await navigator.clipboard.writeText(url).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          })
        }
        className="btn btn-ghost"
      >
        {copied ? <Check aria-hidden className="size-4 text-ok" /> : <Globe aria-hidden className="size-4" />}
        {copied ? "Lien copié" : link ? "Copier le lien public" : "Générer un lien public"}
      </button>
      {full && <span className="max-w-[320px] truncate text-[11.5px] text-text-3" title={full}>{full}</span>}
      {error && <span className="text-[12px] text-danger">{error}</span>}
    </div>
  );
}

/** Statut, confidentialité et agents autorisés. */
export function AccessForm({ file, status, confidential, agents }: { file: string; status: string; confidential: boolean; agents: Option[] }) {
  const [state, action] = useActionState<FileState, FormData>(setFileAccess, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="file" value={file} />
      <Select label="Statut" name="status" defaultValue={status} options={["Ouvert", "Clos"]} />
      <Checkbox label="Confidentiel" name="confidential" defaultChecked={confidential} />
      <label className="block space-y-1.5">
        <span className="block text-[13px] font-medium text-text-2">Autoriser un agent</span>
        <select name="agent" defaultValue="" className={field}>
          <option value="">Personne de plus</option>
          {agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </label>
      <FormMessage state={state} />
      <SubmitButton>Enregistrer</SubmitButton>
    </form>
  );
}

/** Fenêtre « Attribuer » du dispatch : enquêteur principal, équipe, priorité. */
export function DispatchForm({ file, name, lead, team, priority, agents, label = "Attribuer" }: { file: string; name: string; lead?: string; team: string[]; priority?: string; agents: Option[]; label?: string }) {
  return (
    <Modal title="Attribuer le dossier" subtitle={name} triggerClass="btn btn-ghost h-9" trigger={label}>
      {(close) => <DispatchFields close={close} file={file} lead={lead} team={team} priority={priority} agents={agents} />}
    </Modal>
  );
}
function DispatchFields({ close, file, lead, team, priority, agents }: { close: () => void; file: string; lead?: string; team: string[]; priority?: string; agents: Option[] }) {
  const [state, action] = useActionState<FileState, FormData>(dispatchFile, {});
  useEffect(() => {
    if (state.ok) close();
  }, [state, close]);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="file" value={file} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Enquêteur principal" name="lead" defaultValue={lead ?? ""} allowEmpty placeholder="Personne" options={agents.map((a) => ({ value: a.id, label: a.name }))} />
        <Select label="Priorité" name="priority" defaultValue={priority ?? "Normale"} options={[...FILE_PRIORITIES]} />
      </div>
      <fieldset className="min-w-0">
        <legend className={lbl}>Équipe</legend>
        {agents.length ? (
          <div className="grid max-h-56 gap-2 overflow-y-auto rounded-md border border-line p-3 sm:grid-cols-2">
            {agents.map((a) => <Checkbox key={a.id} label={a.name} name="team" value={a.id} defaultChecked={team.includes(a.id)} />)}
          </div>
        ) : (
          <p className="text-[13px] text-text-3">Aucun agent au Platoon C.</p>
        )}
      </fieldset>
      <FormMessage state={state} />
      <ModalActions onCancel={close}>
        <SubmitButton>Enregistrer</SubmitButton>
      </ModalActions>
    </form>
  );
}
