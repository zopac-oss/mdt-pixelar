import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { canFlagCitizen, requireMe } from "@/lib/me";
import { listRaTemplates, RA_TEMPLATES_PAGE } from "@/lib/ra-templates";
import { can } from "@/lib/service";
import { Builder } from "./Builder";

export const metadata: Metadata = { title: "Builders Templates RA" };

export default async function RaTemplatesPage() {
  const me = await requireMe();
  const spv = canFlagCitizen(me);
  const [templates, create, edit, admin] = await Promise.all([listRaTemplates(), can(me, RA_TEMPLATES_PAGE, "create", spv), can(me, RA_TEMPLATES_PAGE, "edit", spv), can(me, RA_TEMPLATES_PAGE, "admin", spv)]);
  return (
    <>
      <PageHeader title="Builders Templates RA" description="Une template par situation. Les agents la choisissent en rédigeant leur rapport d'arrestation (onglet « Rapport et chefs »)." />
      <Builder templates={templates} rights={{ create, edit, admin }} />
    </>
  );
}
