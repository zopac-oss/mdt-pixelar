import { listVehicles } from "@/lib/data";

/** Plaques connues du registre, proposées pendant la saisie. */
export async function PlateList() {
  const vehicles = await listVehicles();
  return (
    <datalist id="td-plates">
      {vehicles.map((v) => (
        <option key={v.id} value={v.plate}>{`${v.model}${v.color ? ` · ${v.color}` : ""}`}</option>
      ))}
    </datalist>
  );
}
