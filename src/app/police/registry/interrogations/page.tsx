import type { Metadata } from "next";
import { StatementRegister } from "../_statements";

export const metadata: Metadata = { title: "Interrogatoires" };

export default function Page() {
  return <StatementRegister kind="Interrogatoire" title="Interrogatoires" description="Les interrogatoires menés au poste, liés au dossier du citoyen." action="Nouvel interrogatoire" />;
}
