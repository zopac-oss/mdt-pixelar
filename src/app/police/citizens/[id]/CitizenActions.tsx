"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { ArrowLeft, CalendarClock, FilePen, FolderArchive, Landmark, MessageSquareWarning, Plus, Receipt, ScrollText, Siren, Watch, X, type LucideIcon } from "lucide-react";
import { EntryFormBody, type FieldSpec } from "../../registry/EntryForm";
import type { RegisterKind } from "../../registry/actions";

type Form = { key: string; label: string; hint: string; icon: LucideIcon; kind: RegisterKind; title: string; fields: FieldSpec[] };
type Item = Form | { key: string; label: string; hint: string; icon: LucideIcon; href: string };

/**
 * « Nouvelles actions » de la fiche : une fenêtre au centre de l'écran avec les actions,
 * puis le formulaire choisi, le citoyen déjà renseigné.
 */
export function CitizenActions({ citizenId, name, forms, citizens = [] }: { citizenId: string; name: string; forms: Record<string, FieldSpec[]>; citizens?: { id: string; name: string }[] }) {
  const [current, setCurrent] = useState<Form | null>(null);
  const [done, setDone] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);

  const items: Item[] = [
    { key: "ra", label: "Rédiger un RA", hint: "Rapport d'arrestation", icon: FilePen, href: `/police/registry/arrest-reports/nouveau?citizen=${citizenId}` },
    { key: "dossier", label: "Dossier d'arrestation", hint: "Casier et rapports, à imprimer", icon: FolderArchive, href: `/police/citizens/${citizenId}/dossier` },
    { key: "wanted", label: "Mettre en Most wanted", hint: "Mandat d'arrêt, visible sur l'accueil", icon: Siren, kind: "warrant", title: `Mettre ${name} en Most wanted`, fields: forms.wanted },
    { key: "summons", label: "Convocation", hint: "Rendez-vous au poste", icon: CalendarClock, kind: "summons", title: `Convoquer ${name}`, fields: forms.summons },
    { key: "ticket", label: "Ticket routier", hint: "Contravention du Code pénal", icon: Receipt, kind: "ticket", title: `Ticket routier pour ${name}`, fields: forms.ticket },
    { key: "complaint", label: "Plainte", hint: "Déposée par ce citoyen", icon: MessageSquareWarning, kind: "statement", title: `Plainte déposée par ${name}`, fields: forms.complaint },
    { key: "complaint-against", label: "Plainte contre ce citoyen", hint: "Déposée à son encontre", icon: MessageSquareWarning, kind: "statement", title: `Plainte contre ${name}`, fields: forms.complaintAgainst },
    { key: "deposition", label: "Déposition", hint: "Témoin, victime ou suspect", icon: ScrollText, kind: "statement", title: `Déposition de ${name}`, fields: forms.deposition },
    { key: "bracelet", label: "Bracelet électronique", hint: "Pose pour 72 h au plus", icon: Watch, kind: "bracelet", title: `Bracelet électronique pour ${name}`, fields: forms.bracelet },
    { key: "prison", label: "Prison fédérale", hint: "Peine longue, en jours", icon: Landmark, kind: "prison", title: `Incarcérer ${name} en prison fédérale`, fields: forms.prison },
  ];

  function openMenu() {
    setDone(undefined);
    setCurrent(null);
    dialog.current?.showModal();
  }
  const close = useCallback(() => dialog.current?.close(), []);
  const saved = useCallback(() => {
    setDone(current?.label);
    dialog.current?.close();
  }, [current]);

  const tile = "flex items-start gap-3 rounded-xl border border-line bg-raised/50 p-3.5 text-left transition-[background-color,border-color] duration-150 hover:border-line-strong hover:bg-hover";
  const body = (it: Item) => {
    const Icon = it.icon;
    return (
      <>
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-raised text-text-2">
          <Icon aria-hidden className="size-[18px]" />
        </span>
        <span className="min-w-0">
          <span className="block text-[13.5px] font-medium">{it.label}</span>
          <span className="block text-[12px] text-text-3">{it.hint}</span>
        </span>
      </>
    );
  };

  return (
    <>
      <button type="button" onClick={openMenu} aria-haspopup="dialog" className="btn btn-primary h-10 w-full justify-center">
        <Plus aria-hidden className="size-4" />
        Nouvelles actions
      </button>
      {done && (
        <p role="status" className="text-center text-[12.5px] text-ok">
          {done} : enregistré.
        </p>
      )}

      <dialog
        ref={dialog}
        onClose={() => setCurrent(null)}
        aria-label="Nouvelles actions"
        className="m-auto max-h-[calc(100dvh-32px)] w-[min(640px,calc(100vw-24px))] overflow-y-auto rounded-2xl border border-line-strong bg-panel p-0 text-text shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop:bg-black/60"
      >
        <div className="relative p-6">
          <button type="button" onClick={close} aria-label="Fermer" className="absolute top-4 right-4 grid size-8 place-items-center rounded-full text-text-3 hover:bg-hover hover:text-text">
            <X aria-hidden className="size-4" />
          </button>
          {current ? (
            <>
              <button type="button" onClick={() => setCurrent(null)} className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-text-2 hover:text-text">
                <ArrowLeft aria-hidden className="size-3.5" />
                Toutes les actions
              </button>
              <EntryFormBody key={current.key} kind={current.kind} title={current.title} fields={current.fields} citizens={citizens} onClose={close} onDone={saved} wide={false} />
            </>
          ) : (
            <>
              <h2 className="text-[16px] font-semibold">Nouvelles actions</h2>
              <p className="mt-0.5 mb-4 text-[13px] text-text-3">Pour {name}.</p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {items.map((it) =>
                  "href" in it ? (
                    <Link key={it.key} href={it.href} className={tile}>
                      {body(it)}
                    </Link>
                  ) : (
                    <button key={it.key} type="button" onClick={() => setCurrent(it)} className={tile}>
                      {body(it)}
                    </button>
                  ),
                )}
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
