import { redirect } from "next/navigation";

/** Les infractions routières passent par les tickets routiers. */
export default function InfractionsPage() {
  redirect("/police/registry/tickets");
}
