import type { Metadata } from "next";
import { formatDateTime } from "@/lib/data";
import { Empty, PageHeader, Panel } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Input } from "@/components/form";
import { DataTable } from "@/components/DataTable";
import { Tabs } from "@/components/Tabs";
import { Plate } from "../../registry/_cells";
import { deleteBoot, poseBoot, removeBoot } from "../actions";
import { RowDelete } from "../../registry/RowDelete";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";

import { listBoots } from "../data";
import { photosOf } from "../model";
import { PlateList } from "../Plates";
import { PhotoInput } from "@/components/PhotoInput";

export const metadata: Metadata = { title: "Sabots" };

export default async function BootsPage() {
  const [boots, me] = await Promise.all([listBoots(), requireMe()]);
  const canDelete = await can(me, "/police/traffic/sabots", "admin", isHighRank(me));
  const posed = boots.filter((b) => !b.removed);
  const history = boots.filter((b) => b.removed);

  const current = posed.length ? (
    <ul className="divide-y divide-line card">
      {posed.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
          {photosOf(b).length > 0 && (
            <span className="flex shrink-0 gap-1.5">
              {photosOf(b).map((src, n) => (
                <a key={n} href={src} target="_blank" rel="noreferrer" aria-label={`Photo ${n + 1} du sabot sur ${b.plate}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="size-14 rounded-md object-cover" />
                </a>
              ))}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 text-[13.5px]">
              <Plate>{b.plate}</Plate>
              <span className="truncate">{b.place}</span>
            </span>
            <span className="mt-1 block text-[12.5px] text-text-2">{b.reason}</span>
            <span className="block text-[12px] text-text-3">Posé le {formatDateTime(b.createdAt)} par {b.by}</span>
          </span>
          <form action={removeBoot} className="flex items-center gap-3">
            <input type="hidden" name="id" value={b.id} />
            <label className="flex items-center gap-2 text-[13px] text-text-2">
              <input type="checkbox" name="paid" className="size-4 accent-[var(--color-accent)]" />
              Amende payée
            </label>
            <button type="submit" className="btn btn-ghost h-9">Retirer</button>
          </form>
          {canDelete && <RowDelete action={deleteBoot.bind(null, b.id)} label={`le sabot de ${b.plate}`} />}
        </li>
      ))}
    </ul>
  ) : (
    <div className="card"><Empty>Aucun sabot posé.</Empty></div>
  );

  const past = (
    <DataTable
      searchPlaceholder="Plaque, lieu ou motif"
      columns={[{ label: "Plaque" }, { label: "Lieu" }, { label: "Motif" }, { label: "Posé" }, { label: "Retiré" }, { label: "Amende", align: "right" }, ...(canDelete ? [{ label: "", className: "w-10" }] : [])]}
      rows={history.map((b) => ({
        id: b.id,
        search: `${b.plate} ${b.place} ${b.reason}`,
        cells: [
          <Plate key="p">{b.plate}</Plate>,
          <span key="l" className="text-[13px]">{b.place}</span>,
          <span key="m" className="text-[13px] text-text-2">{b.reason}</span>,
          <span key="a" className="text-[12.5px] text-text-3">{formatDateTime(b.createdAt)}<br />{b.by}</span>,
          <span key="r" className="text-[12.5px] text-text-3">{formatDateTime(b.removed!.at)}<br />{b.removed!.by}</span>,
          <span key="f" className={b.removed!.paid ? "text-ok" : "text-danger"}>{b.removed!.paid ? "Payée" : "Non payée"}</span>,
          ...(canDelete ? [<RowDelete key="x" action={deleteBoot.bind(null, b.id)} label={`le sabot de ${b.plate}`} />] : []),
        ],
      }))}
      empty="Aucun sabot retiré."
    />
  );

  return (
    <>
      <PageHeader title="Sabots" description="Qui a posé le sabot, quand, où et pourquoi, puis qui l'a retiré. Le registre des véhicules affiche « Sabot posé »." />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Tabs
          tabs={[
            { id: "poses", label: "Posés", count: posed.length, content: current },
            { id: "historique", label: "Historique", count: history.length, content: past },
          ]}
        />
        <Panel title="Poser un sabot">
          <ActionForm action={poseBoot} submit="Poser le sabot" reset className="space-y-4 p-5">
            <Input label="Plaque" name="plate" required list="td-plates" placeholder="Ex. 12ABC345" maxLength={9} autoComplete="off" className="font-mono uppercase" />
            <PlateList />
            <Input label="Lieu" name="place" required placeholder="Ex. Parking de Pillbox" />
            <Input label="Motif" name="reason" required placeholder="Ex. Stationnement sur place handicapé" />
            <PhotoInput />
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
