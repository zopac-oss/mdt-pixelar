import { redirect } from "next/navigation";

/** La Metro n'a plus de page d'accueil (retirée par Kiwis) : on arrive sur ses rapports. */
export default function MetroHome() {
  redirect("/police/enquete/rapports");
}
