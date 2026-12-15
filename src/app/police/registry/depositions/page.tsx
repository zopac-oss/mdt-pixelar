import type { Metadata } from "next";
import { StatementRegister } from "../_statements";

export const metadata: Metadata = { title: "Dépositions" };

export default function Page() {
  return <StatementRegister kind="Déposition" title="Dépositions" description="Chaque déposition indique le rôle de la personne : témoin, victime ou suspect." action="Prendre une déposition" />;
}
