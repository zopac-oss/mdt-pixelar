"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { ChevronRight, Crosshair, Plus, Siren } from "lucide-react";
import { Modal } from "@/components/Modal";
import { cn } from "@/lib/cn";
import { OpenIncidentBody } from "./IncidentForms";

export type RailItem = { id: string; title: string; location: string; openedAt: string; opened: string; infos: number; shooting: boolean };

const PAGE = 30;
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Liste des incidents (en cours puis clôturés, filtrables), toujours à gauche de l'incident ouvert. */
export function IncidentRail({ active, closed, gangs }: { active: RailItem[]; closed: RailItem[]; gangs: { id: string; label: string }[] }) {
  const path = usePathname();
  const current = path.split("/")[3];
  const [place, setPlace] = useState("");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(0);

  const shown = useMemo(() => {
    const p = norm(place.trim());
    const q = norm(query.trim());
    return closed.filter(
      (i) =>
        (!p || norm(i.location).includes(p)) &&
        (!q || norm(`${i.title} ${i.opened} ${i.id}`).includes(q)) &&
        (!from || i.openedAt.slice(0, 10) >= from) &&
        (!type || (type === "Fusillade") === i.shooting),
    );
  }, [closed, place, query, from, type]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const at = Math.min(page, pages - 1);
  const slice = shown.slice(at * PAGE, at * PAGE + PAGE);
  const filter = (set: (v: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    setPage(0);
  };

  return (
    <aside
      aria-label="Liste des incidents"
      className={cn(
        "card mb-5 flex-col overflow-hidden lg:sticky lg:top-[calc(var(--topbar-h)+4px)] lg:mb-0 lg:flex lg:max-h-[calc(100dvh-var(--topbar-h)-24px)]",
        // Sur téléphone, l'incident ouvert prend tout l'écran
        current ? "hidden" : "flex",
      )}
    >
      <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
        <Siren aria-hidden className="size-[18px] shrink-0 text-accent" />
        <h2 className="min-w-0 flex-1 truncate text-[13px] font-semibold tracking-[0.06em] uppercase">Incidents actifs</h2>
        <Modal
          trigger={<Plus aria-hidden className="size-4" />}
          triggerLabel="Ouvrir un incident"
          triggerClass="grid size-9 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-accent text-on-accent hover:bg-accent-hover"
          title="Nouvel incident"
          width={560}
        >
          {(close) => <OpenIncidentBody onClose={close} />}
        </Modal>
      </div>
      <div className="border-b border-line p-3">
        <Modal
          trigger={<><Crosshair aria-hidden className="size-4" />Dossier Fusillade</>}
          triggerClass="flex h-10 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-danger/40 bg-danger-soft text-[13px] font-semibold text-danger hover:bg-danger/20"
          title="Nouveau dossier fusillade"
          subtitle="Gangs impliqués et lieu. Le dossier suit la procédure : individus et appartenance, blessés, photos classées."
          width={560}
        >
          {(close) => <OpenIncidentBody onClose={close} gangs={gangs} />}
        </Modal>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2">
        <Label>
          <span aria-hidden className="size-1.5 rounded-full bg-danger" />
          En cours · {active.length}
        </Label>
        {active.length ? (
          <ul>{active.map((i) => <Row key={i.id} item={i} selected={i.id === current} live />)}</ul>
        ) : (
          <p className="px-4 pb-2 text-[12.5px] text-text-3">Aucun incident en cours.</p>
        )}

        <div className="mt-2 border-t border-line">
          <Label>Clôturés · {closed.length}</Label>
          <div className="space-y-2 px-3 pb-2">
            <input value={place} onChange={filter(setPlace)} placeholder="Lieu" aria-label="Filtrer par lieu" className={FIELD} />
            <input value={query} onChange={filter(setQuery)} placeholder="Titre, référence ou date" aria-label="Rechercher un incident clôturé" className={FIELD} />
            <select value={type} onChange={filter(setType)} aria-label="Type d'incident" className={FIELD}>
              <option value="">Tous les types</option>
              <option value="Incident">Incidents</option>
              <option value="Fusillade">Dossiers fusillade</option>
            </select>
            <label className="block">
              <span className="mb-1 block text-[11.5px] text-text-3">Date d&apos;ouverture à partir du</span>
              <input type="date" value={from} onChange={filter(setFrom)} className={FIELD} />
            </label>
            <div className="flex items-center gap-1.5 pt-1 text-[12px] text-text-3">
              <span className="min-w-0 flex-1 truncate tabular">
                {shown.length ? `${at * PAGE + 1}-${at * PAGE + slice.length} sur ${shown.length}` : "Aucun résultat"}
              </span>
              <button type="button" disabled={at === 0} onClick={() => setPage(at - 1)} className={PAGER}>Précédent</button>
              <button type="button" disabled={at >= pages - 1} onClick={() => setPage(at + 1)} className={PAGER}>Suivant</button>
            </div>
          </div>
          <ul>{slice.map((i) => <Row key={i.id} item={i} selected={i.id === current} />)}</ul>
        </div>
      </div>
    </aside>
  );
}

const FIELD = "h-9 w-full rounded-[var(--radius-sm)] border border-line bg-raised px-3 text-[13px] outline-none placeholder:text-text-3 focus:border-accent";
const PAGER = "h-8 rounded-md border border-line px-2.5 text-text-2 hover:bg-hover hover:text-text disabled:opacity-40 disabled:hover:bg-transparent";

function Label({ children }: { children: ReactNode }) {
  return <p className="flex items-center gap-2 px-4 pt-3 pb-1.5 text-[11px] font-semibold tracking-[0.1em] text-text-3 uppercase tabular">{children}</p>;
}

function Row({ item, selected, live }: { item: RailItem; selected: boolean; live?: boolean }) {
  return (
    <li>
      <Link
        href={`/police/incidents/${item.id}`}
        aria-current={selected ? "page" : undefined}
        className={cn(
          "flex min-h-12 items-center gap-2.5 border-l-2 py-2 pr-3 pl-3.5 hover:bg-hover",
          selected ? "border-accent bg-accent-soft" : "border-transparent",
        )}
      >
        {item.shooting ? (
          <Crosshair aria-label="Dossier fusillade" className="size-3.5 shrink-0 text-danger" />
        ) : (
          <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", live ? "bg-danger" : "bg-text-3/60")} />
        )}
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-[13px] font-medium", selected && "text-text")}>{item.title}</span>
          <span className="block truncate text-[11.5px] text-text-3 tabular">
            {item.opened} · {item.infos} information{item.infos > 1 ? "s" : ""}
          </span>
        </span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-text-3" />
      </Link>
    </li>
  );
}
