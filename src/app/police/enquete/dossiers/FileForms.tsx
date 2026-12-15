"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { ImagePlus, Plus } from "lucide-react";
import { Checkbox, FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/form";
import { FILE_TYPES } from "@/lib/data/types";
import { shrinkPhoto } from "../../citizens/photo";
import { imagesOf, usePhotoPaste } from "@/components/photo-paste";
import { addFileDocument, addFileMember, addFilePhoto, createFile, linkFileItem, setFileAccess, type FileState } from "./actions";

type Option = { id: string; name: string };

function useReset(state: FileState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return ref;
}

const field = "h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent";

export function NewFileForm({ groups }: { groups: Option[] }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<FileState, FormData>(createFile, {});
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary">
        <Plus aria-hidden className="size-4" />
        Nouveau dossier
      </button>
    );
  return (
    <form action={action} className="w-full space-y-4 card p-5">
      <h2 className="text-[14.5px] font-semibold">Nouveau dossier</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Input label="Nom" name="name" required autoFocus placeholder="Ex. Ballas de Grove Street" />
        <Select label="Type" name="type" required defaultValue="" options={[...FILE_TYPES]} />
        <label className="block space-y-1.5">
          <span className="block text-[13px] font-medium text-text-2">Groupuscule lié</span>
          <select name="group" defaultValue="" className={field}>
            <option value="">Aucun</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </label>
      </div>
      <Textarea label="Résumé" name="summary" placeholder="Ce que l'on sait, ce que l'on cherche." />
      <Checkbox label="Confidentiel : visible seulement par les agents autorisés" name="confidential" />
      <FormMessage state={state} />
      <div className="flex gap-2">
        <SubmitButton>Créer le dossier</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost h-10">Annuler</button>
      </div>
    </form>
  );
}

export function MemberForm({ file, citizens }: { file: string; citizens: Option[] }) {
  const [state, action] = useActionState<FileState, FormData>(addFileMember, {});
  const ref = useReset(state);
  return (
    <form ref={ref} action={action} className="grid gap-3 border-b border-line p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
      <input type="hidden" name="file" value={file} />
      <label className="block space-y-1.5">
        <span className="block text-[13px] font-medium text-text-2">Citoyen</span>
        <input name="citizen-search" list="file-citizens" placeholder="Rechercher un citoyen…" className={field} onChange={(e) => {
          const hit = citizens.find((c) => c.name === e.target.value);
          (e.target.form?.elements.namedItem("citizen") as HTMLInputElement).value = hit?.id ?? "";
        }} />
        <input type="hidden" name="citizen" />
        <datalist id="file-citizens">
          {citizens.map((c) => (
            <option key={c.id} value={c.name} />
          ))}
        </datalist>
      </label>
      <Input label="Rôle ou note" name="note" placeholder="Ex. Chef, revendeur" />
      <SubmitButton>Ajouter</SubmitButton>
      <div className="sm:col-span-3"><FormMessage state={state} /></div>
    </form>
  );
}

export function DocumentForm({ file }: { file: string }) {
  const [state, action] = useActionState<FileState, FormData>(addFileDocument, {});
  const ref = useReset(state);
  return (
    <form ref={ref} action={action} className="space-y-3 border-b border-line p-5">
      <input type="hidden" name="file" value={file} />
      <Input label="Titre" name="title" required placeholder="Ex. Filature du 12/03" />
      <Textarea label="Contenu" name="text" required />
      <FormMessage state={state} />
      <SubmitButton>Ajouter le document</SubmitButton>
    </form>
  );
}

export function PhotoForm({ file }: { file: string }) {
  const [caption, setCaption] = useState("");
  const [msg, setMsg] = useState<FileState>({});
  const [pending, start] = useTransition();
  const zone = useRef<HTMLDivElement>(null);
  const send = (files: File[]) => {
    const images = imagesOf(files);
    if (!images.length) return setMsg({ error: "Aucune image dans la sélection." });
    start(async () => {
      let added = 0;
      for (const img of images) {
        try {
          const res = await addFilePhoto(file, await shrinkPhoto(img), caption);
          if (res.error) return setMsg(res);
          added++;
        } catch {
          return setMsg({ error: "Une image est illisible." });
        }
      }
      setMsg({ ok: added > 1 ? `${added} photos ajoutées.` : "Photo ajoutée." });
      setCaption("");
    });
  };
  usePhotoPaste(zone, send);
  return (
    <div
      ref={zone}
      data-photo-zone="main"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        send([...e.dataTransfer.files]);
      }}
      className="flex flex-wrap items-end gap-3 border-b border-line p-5"
    >
      <label className="min-w-48 flex-1 space-y-1.5">
        <span className="block text-[13px] font-medium text-text-2">Légende (facultatif)</span>
        <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Ex. QG, entrée nord" className={field} />
      </label>
      <label className={`btn btn-ghost h-10 cursor-pointer ${pending ? "opacity-60" : ""}`}>
        <ImagePlus aria-hidden className="size-4" />
        {pending ? "Envoi…" : "Ajouter des photos"}
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            send([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </label>
      <p className="w-full text-[12px] text-text-3">Un ou plusieurs fichiers, glisser les images ici, ou Ctrl+V. La légende s&apos;applique à toutes.</p>
      <div className="w-full"><FormMessage state={msg} /></div>
    </div>
  );
}

export function LinkForm({ file, what, options }: { file: string; what: "incident" | "statement"; options: Option[] }) {
  const [state, action] = useActionState<FileState, FormData>(linkFileItem, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-3 border-b border-line p-5">
      <input type="hidden" name="file" value={file} />
      <input type="hidden" name="what" value={what} />
      <label className="min-w-56 flex-1 space-y-1.5">
        <span className="block text-[13px] font-medium text-text-2">{what === "incident" ? "Incident" : "Interrogatoire"}</span>
        <select name="item" required defaultValue="" className={field}>
          <option value="" disabled>{options.length ? "Choisir…" : "Rien à ajouter"}</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
        </select>
      </label>
      <SubmitButton>Ajouter</SubmitButton>
      <div className="w-full"><FormMessage state={state} /></div>
    </form>
  );
}

export function AccessForm({ file, status, confidential, agents }: { file: string; status: string; confidential: boolean; agents: Option[] }) {
  const [state, action] = useActionState<FileState, FormData>(setFileAccess, {});
  return (
    <form action={action} className="space-y-3 p-5">
      <input type="hidden" name="file" value={file} />
      <Select label="Statut" name="status" defaultValue={status} options={["Ouvert", "Clos"]} />
      <Checkbox label="Confidentiel" name="confidential" defaultChecked={confidential} />
      <label className="block space-y-1.5">
        <span className="block text-[13px] font-medium text-text-2">Autoriser un agent</span>
        <select name="agent" defaultValue="" className={field}>
          <option value="">Personne de plus</option>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </label>
      <FormMessage state={state} />
      <SubmitButton>Enregistrer</SubmitButton>
    </form>
  );
}
