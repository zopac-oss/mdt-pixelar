import { redirect } from "next/navigation";

/** Ancienne adresse : la carte de territoire est sur /police/enquete/positions. */
export default function TerritoryPage() {
  redirect("/police/enquete/positions");
}
