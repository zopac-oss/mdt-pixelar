"use client";

import { useActionState, useState } from "react";
import { Palette, Plus, Send, Trash2 } from "lucide-react";
import { Modal, ModalActions } from "@/components/Modal";
import { Checkbox, FormMessage, Input, Select, SubmitButton } from "@/components/form";
import { addWebhook, removeWebhook, saveHookFormat, testWebhook, type GestionState } from "../actions";

type Fmt = { title?: string; color?: string; hide?: string[]; link?: boolean; footer?: string; author?: string };
type Sample = { lines?: boolean; title: string; description?: string; fields?: { name: string; value?: string; inline?: boolean }[] };
export type HookView = {
  id: string;
  label: string;
  hint: string;
  fields: string[];
  title: string;
  color: string;
  footer: string;
  author: string;
  descName?: string;
  sample: Sample;
  format: Fmt;
  /** Salons reliés : `hook` et `index` les retrouvent côté serveur, `only` nomme le seul document reçu. */
  entries: { hook: string; index: number; only?: string; name?: string; addedAt: string; addedBy: string }[];
  /** Documents de la catégorie, qui ont leur propre mise en forme. */
  docs: HookView[];
};

/** Aperçu du message tel qu'il arrivera dans le salon. */
function Preview({ h, f }: { h: HookView; f: Required<Pick<Fmt, "title" | "color" | "footer" | "author">> & { link: boolean; hide: string[] } }) {
  const title = (f.title || h.title).replace(/\{titre\}/g, h.sample.title);
  const desc = h.descName && f.hide.includes(h.descName) ? undefined : h.sample.description;
  const fields = (h.sample.fields ?? []).filter((x) => !f.hide.includes(x.name));
  return (
    <div className="rounded-md bg-[#2b2d31] p-3 text-[13px] text-[#dbdee1]">
      <p className="mb-1.5 flex items-baseline gap-2">
        <span className="font-semibold text-white">{f.author || h.author}</span>
        <span className="rounded bg-[#5865f2] px-1 text-[9.5px] font-semibold text-white">APP</span>
      </p>
      <div className="rounded border-l-4 bg-[#232428] px-3 py-2.5" style={{ borderColor: f.color }}>
        <p className={f.link ? "font-semibold text-[#00a8fc]" : "font-semibold text-white"}>{title}</p>
        {desc && <p className="mt-1 text-[12.5px] whitespace-pre-line">{desc}</p>}
        {h.sample.lines && (
          <div className="mt-1.5 flex items-start gap-3">
            <ul className="min-w-0 flex-1 space-y-0.5 text-[12.5px]">
              {fields.map((x) => (
                <li key={x.name}>
                  <span className="font-semibold text-white">{x.name} :</span> {String(x.value).replace(/`/g, "")}
                </li>
              ))}
            </ul>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lspd.png" alt="" className="size-12 shrink-0 object-contain" />
          </div>
        )}
        {!h.sample.lines && fields.length > 0 && (
          <div className="mt-2 grid grid-cols-3 gap-x-3 gap-y-2">
            {fields.map((x) => (
              <div key={x.name} className={x.inline === false ? "col-span-3" : ""}>
                <p className="text-[11.5px] font-semibold text-white">{x.name}</p>
                <p className="text-[12px]">{x.value}</p>
              </div>
            ))}
          </div>
        )}
        <p className="mt-2 text-[11px] text-[#949ba4]">{f.footer || h.footer} · aujourd&apos;hui</p>
      </div>
    </div>
  );
}

function FormatForm({ h, close }: { h: HookView; close: () => void }) {
  const [state, action] = useActionState<GestionState, FormData>(saveHookFormat, {});
  const [f, setF] = useState({
    title: h.format.title ?? "",
    author: h.format.author ?? "",
    color: h.format.color ?? h.color,
    footer: h.format.footer ?? "",
    link: h.format.link ?? true,
    hide: h.format.hide ?? [],
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  return (
    <form action={action}>
      <input type="hidden" name="hook" value={h.id} />
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-3">
          <Input label="Titre" name="title" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder={h.title} hint="{titre} est remplacé par le titre du document." />
          <Input label="Nom de l'expéditeur" name="author" value={f.author} onChange={(e) => set("author", e.target.value)} placeholder={h.author} />
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-2">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium">Couleur</span>
              <input type="color" value={f.color} onChange={(e) => set("color", e.target.value)} className="h-10 w-14 cursor-pointer rounded-md border border-line bg-panel p-1" aria-label="Couleur du message" />
            </label>
            <Input label="Code couleur" name="color" value={f.color} onChange={(e) => set("color", e.target.value)} placeholder={h.color} />
          </div>
          <Input label="Pied de message" name="footer" value={f.footer} onChange={(e) => set("footer", e.target.value)} placeholder={h.footer} />
          <Checkbox label="Titre cliquable vers le MDT" name="link" checked={f.link} onChange={(e) => set("link", e.target.checked)} />
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium">Informations affichées</legend>
            <div className="grid grid-cols-2 gap-y-1.5">
              {h.fields.map((name) => (
                <Checkbox
                  key={name}
                  label={name}
                  name={`show:${name}`}
                  checked={!f.hide.includes(name)}
                  onChange={(e) => set("hide", e.target.checked ? f.hide.filter((x) => x !== name) : [...f.hide, name])}
                />
              ))}
            </div>
          </fieldset>
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-medium">Aperçu</p>
          <Preview h={h} f={f} />
        </div>
      </div>
      <FormMessage state={state} />
      <ModalActions onCancel={close}>
        <SubmitButton>Enregistrer</SubmitButton>
      </ModalActions>
    </form>
  );
}

/** Une catégorie envoie des logs et parfois des documents complets : chacun a sa mise en forme. */
function FormatPicker({ h, close }: { h: HookView; close: () => void }) {
  const all = [h, ...h.docs];
  const [id, setId] = useState(h.id);
  return (
    <>
      {h.docs.length > 0 && (
        <div className="mb-4">
          <Select label="Message" value={id} onChange={(e) => setId(e.target.value)} options={all.map((x) => ({ value: x.id, label: x.id === h.id ? "Logs" : x.label }))} />
        </div>
      )}
      <FormatForm key={id} h={all.find((x) => x.id === id) ?? h} close={close} />
    </>
  );
}

function AddForm({ h, close }: { h: HookView; close: () => void }) {
  const [state, action] = useActionState<GestionState, FormData>(addWebhook, {});
  return (
    <form action={action} className="space-y-3">
      {h.docs.length ? (
        <Select label="Ce salon reçoit" name="hook" defaultValue={h.id} options={[{ value: h.id, label: "Toute la catégorie" }, ...h.docs.map((d) => ({ value: d.id, label: `Seulement : ${d.label}` }))]} />
      ) : (
        <input type="hidden" name="hook" value={h.id} />
      )}
      <Input label="Nom du salon" name="name" placeholder="Ex. #rapports-arrestation" hint="Facultatif, pour s'y retrouver." />
      <Input label="Adresse du webhook" name="url" type="url" required autoComplete="off" spellCheck={false} placeholder="https://discord.com/api/webhooks/…" hint="Discord : Paramètres du salon › Intégrations › Webhooks › Copier l'URL du webhook." />
      <FormMessage state={state} />
      <ModalActions onCancel={close}>
        <SubmitButton>Ajouter</SubmitButton>
      </ModalActions>
    </form>
  );
}

export function HookRow({ h }: { h: HookView }) {
  const n = h.entries.length;
  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: n ? (h.format.color ?? h.color) : "var(--line-strong)" }} />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium">{h.label}</p>
          <p className="text-[12.5px] text-text-3">
            {n ? `${n} salon${n > 1 ? "s" : ""} relié${n > 1 ? "s" : ""}` : "Aucun salon relié"} · {h.hint}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Modal trigger={<><Palette size={15} aria-hidden /> Mise en forme</>} triggerClass="btn btn-ghost h-9" title={`Mise en forme · ${h.label}`} subtitle="Le message envoyé dans chaque salon relié." width={820}>
            {(close) => <FormatPicker h={h} close={close} />}
          </Modal>
          <Modal trigger={<><Plus size={15} aria-hidden /> Ajouter un webhook</>} triggerClass="btn btn-ghost h-9" title={`Ajouter un webhook · ${h.label}`}>
            {(close) => <AddForm h={h} close={close} />}
          </Modal>
        </div>
      </div>
      {n > 0 && (
        <ul className="mt-3 space-y-1.5 sm:pl-5">
          {h.entries.map((e, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-raised px-3 py-2 text-[13px]">
              <span className="min-w-0 flex-1 truncate">
                <span className="font-medium">{e.name || `Webhook ${i + 1}`}</span>
                {e.only && <span className="text-text-2"> · seulement : {e.only}</span>}
                {e.addedBy && <span className="text-text-3"> · ajouté par {e.addedBy}</span>}
              </span>
              <form action={testWebhook}>
                <input type="hidden" name="hook" value={e.hook} />
                <input type="hidden" name="index" value={e.index} />
                <button type="submit" className="btn btn-ghost h-8 !px-3 text-[12.5px]" title="Envoie un message d'exemple dans ce salon">
                  <Send size={13} aria-hidden /> Envoyer un essai
                </button>
              </form>
              <form action={removeWebhook}>
                <input type="hidden" name="hook" value={e.hook} />
                <input type="hidden" name="index" value={e.index} />
                <button type="submit" className="btn btn-ghost h-8 !px-3 text-[12.5px] text-danger" aria-label={`Retirer ${e.name || `le webhook ${i + 1}`}`}>
                  <Trash2 size={13} aria-hidden /> Retirer
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
