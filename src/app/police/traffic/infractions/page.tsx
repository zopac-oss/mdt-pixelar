import { Trash2 } from "lucide-react";
import { commands, isHighRank, requireMe } from "@/lib/me";
import { ConfirmAction } from "@/components/ConfirmAction";
import { deleteDivisionItem } from "@/lib/division-actions";
import type { Metadata } from "next";
import { directory, formatDateTime, getCharge, listVehicles } from "@/lib/data";
import { PageHeader, Panel } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Input, Select } from "@/components/form";
import { DataTable } from "@/components/DataTable";
import { CitizenLink, Plate } from "../../registry/_cells";
import { AutoSubmitSelect } from "../../academy/AutoSubmit";
import { addInfraction, setInfractionState } from "../actions";
import { listInfractions } from "../data";
import { INFRACTION_STATES, normPlate, photosOf, ROAD_CHARGES } from "../model";
import { PlateList } from "../Plates";
import { PhotoInput } from "@/components/PhotoInput";

export const metadata: Metadata = { title: "Véhicules en infraction" };

export default async function InfractionsPage() {
  const [rows, vehicles, dir, me] = await Promise.all([listInfractions(), listVehicles(), directory(), requireMe()]);
  const lead = commands(me, "Traffic Division") || isHighRank(me);
  const owner = (plate: string) => vehicles.find((v) => normPlate(v.plate) === plate)?.ownerId;
  return (
    <>
      <PageHeader title="Véhicules en infraction" description="L'agent et l'heure sont remplis tout seuls. L'infraction apparaît aussi dans le registre des véhicules." />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <DataTable
          searchPlaceholder="Plaque, infraction ou lieu"
          filters={[...INFRACTION_STATES]}
          columns={[{ label: "Date" }, { label: "Plaque" }, { label: "Propriétaire" }, { label: "Infraction" }, { label: "Lieu" }, { label: "Agent" }, { label: "État", align: "right" }]}
          rows={rows.map((i) => {
            const charge = getCharge(i.chargeCode);
            const ownerId = owner(i.plate);
            return {
              id: i.id,
              agent: dir.agentName(i.by),
              filter: i.state,
              search: `${i.plate} ${charge?.label ?? ""} ${i.place} ${ownerId ? dir.citizenName(ownerId) : ""}`,
              cells: [
                <span key="d" className="ident text-[12.5px] text-text-2">{formatDateTime(i.at)}</span>,
                <span key="p" className="flex items-center gap-2">
                  <Plate>{i.plate}</Plate>
                  {photosOf(i).map((src, n) => (
                    <a key={n} href={src} target="_blank" rel="noreferrer" aria-label={`Photo ${n + 1} de ${i.plate}`} className="relative z-[1] shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" className="size-8 rounded-sm border border-line object-cover" />
                    </a>
                  ))}
                </span>,
                <CitizenLink key="o" id={ownerId} name={ownerId ? dir.citizenName(ownerId) : undefined} />,
                <span key="c" className="text-[13px]">{charge ? `${charge.ref ?? charge.code} · ${charge.label}` : i.chargeCode}</span>,
                <span key="l" className="text-[13px] text-text-2">{i.place}</span>,
                <span key="a" className="text-[12.5px] text-text-3">{i.by}</span>,
                <span key="s" className="relative z-[1] flex items-center justify-end gap-1">
                  <form action={setInfractionState}>
                    <input type="hidden" name="id" value={i.id} />
                    <AutoSubmitSelect label={`État de l'infraction ${i.plate}`} name="state" value={i.state} options={INFRACTION_STATES} placeholder="État" />
                  </form>
                  {lead && (
                    <ConfirmAction action={deleteDivisionItem.bind(null, "td-infraction", i.id, true)} ask={`Supprimer l'infraction ${i.plate} ?`} label={`Supprimer l'infraction ${i.plate}`} className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-danger-soft hover:text-danger">
                      <Trash2 aria-hidden className="size-4" />
                    </ConfirmAction>
                  )}
                </span>,
              ],
            };
          })}
          empty="Aucune infraction enregistrée."
        />
        <Panel title="Ajouter une infraction">
          <ActionForm action={addInfraction} submit="Ajouter" reset className="space-y-4 p-5">
            <Input label="Plaque" name="plate" required list="td-plates" placeholder="Ex. 12ABC345" maxLength={9} autoComplete="off" className="font-mono uppercase" />
            <PlateList />
            <Select
              label="Infraction"
              name="charge"
              required
              options={ROAD_CHARGES.map((c) => ({ value: c.code, label: `${c.ref ?? c.code} · ${c.label}` }))}
            />
            <Input label="Lieu" name="place" required placeholder="Ex. Vinewood Blvd" />
            <Input label="Date et heure" name="at" type="datetime-local" hint="Vide : maintenant." />
            <PhotoInput />
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
