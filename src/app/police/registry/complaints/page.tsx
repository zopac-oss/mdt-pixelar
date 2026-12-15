import type { Metadata } from "next";
import { StatementRegister } from "../_statements";

export const metadata: Metadata = { title: "Plaintes" };

export default function Page() {
  return <StatementRegister kind="Plainte" title="Plaintes" description="Les plaintes déposées au poste ou sur le terrain." action="Enregistrer une plainte" />;
}
