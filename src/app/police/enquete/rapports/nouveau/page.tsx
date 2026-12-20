import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireMe } from "@/lib/me";
import { BackLink } from "@/components/ui";
import { MetroTitle } from "../../MetroTitle";
import { metroAccess, myPoles } from "../../access";
import { platoon } from "../../poles/platoons";
import { PoleIcon } from "../../PoleIcon";
import { ReportForm } from "../ReportForm";
import { reportOptions } from "../options";
import { typesFor } from "../types";
import { TypeList } from "../TypeList";

export const metadata: Metadata = { title: "Nouveau rapport Metro" };

export default async function NewMetroReportPage({ searchParams }: PageProps<"/police/enquete/rapports/nouveau">) {
  const sp = await searchParams;
  const me = await requireMe();
  const a = await metroAccess(me);
  const poles = myPoles(a);
  const p = platoon(String(sp.pole ?? "")) ?? (poles.length === 1 ? poles[0] : undefined);
  const allowed = !!p && poles.some((x) => x.slug === p.slug);
  const t = allowed ? typesFor(p.slug).find((x) => x.id === sp.type) : undefined;
  const preset = { file: String(sp.dossier ?? "") || undefined, incident: String(sp.incident ?? "") || undefined, group: String(sp.groupe ?? "") || undefined };
  const keep = Object.entries({ dossier: preset.file, incident: preset.incident, groupe: preset.group }).filter(([, v]) => v).map(([k, v]) => `&${k}=${v}`).join("");

  if (!poles.length)
    return (
      <>
        <BackLink href="/police/enquete/rapports">Rapports Metro</BackLink>
        <p className="card p-6 text-[14px] text-text-2">Vous n&apos;êtes membre d&apos;aucun pôle : le chef de pôle ou le commandement de la Metro peut vous y ajouter.</p>
      </>
    );

  if (!allowed || !p)
    return (
      <>
        <BackLink href="/police/enquete/rapports">Rapports Metro</BackLink>
        <MetroTitle title="Nouveau rapport" description="Pour quel pôle rédigez-vous ?" />
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {poles.map((x) => (
            <li key={x.slug}>
              <Link href={`?pole=${x.slug}${keep}`} className="flex items-center gap-3 card px-4 py-4 transition-colors duration-150 hover:border-line-strong hover:bg-hover">
                <PoleIcon slug={x.slug} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-semibold">{x.name}</span>
                  <span className="block truncate text-[12.5px] text-text-3">{x.unit}</span>
                </span>
                <ChevronRight aria-hidden className="size-4 text-text-3" />
              </Link>
            </li>
          ))}
        </ul>
      </>
    );

  if (!t)
    return (
      <>
        <BackLink href={poles.length > 1 ? `/police/enquete/rapports/nouveau?${keep.slice(1)}` : "/police/enquete/rapports"}>{poles.length > 1 ? "Changer de pôle" : "Rapports Metro"}</BackLink>
        <MetroTitle title={`Nouveau rapport · ${p.name}`} description={`${p.unit} : choisissez le modèle.`} />
        <TypeList pole={p.slug} href={(x) => `?pole=${p.slug}&type=${x.id}${keep}`} />
      </>
    );

  const options = await reportOptions(me, a);
  return (
    <>
      <BackLink href={`/police/enquete/rapports/nouveau?pole=${p.slug}${keep}`}>Changer de modèle</BackLink>
      <MetroTitle title={t.label} description={`${t.pole === "all" ? "Rapport commun à tous les Platoons" : `Rapport propre au ${p.name}`} · rédigé pour le ${p.name}. Soumis, il part à l'encadrement pour validation.`} />
      <p className="mb-4 max-w-4xl rounded-[var(--radius)] border border-line bg-raised/40 px-4 py-3 text-[13px] leading-relaxed text-text-2"><span className="font-medium text-text">À quoi sert ce rapport : </span>{t.purpose}</p>
      <ReportForm type={t} pole={p.slug} options={options} preset={preset} />
    </>
  );
}
