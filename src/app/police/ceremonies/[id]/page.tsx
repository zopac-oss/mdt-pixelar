import { notFound } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Badge, PageHeader } from "@/components/ui";
import { ConfirmAction } from "@/components/ConfirmAction";
import { GRADES } from "@/lib/accounts";
import { requireMe } from "@/lib/me";
import { get } from "@/lib/store";
import { showWhen } from "@/lib/when";
import { formatDateTime } from "@/lib/data";
import { canDecide } from "../access";
import { deleteCeremony, refreshCeremony, setCeremonyStatus } from "../actions";
import { CEREMONY_PAGE, progress, type Ceremony } from "../types";
import { Grid } from "./Grid";

export async function generateMetadata({ params }: PageProps<"/police/ceremonies/[id]">) {
  const { id } = await params;
  const c = await get<Ceremony>("ceremony", id);
  return { title: c ? c.title : "Cérémonie introuvable" };
}

export default async function CeremonyPage({ params }: PageProps<"/police/ceremonies/[id]">) {
  const { id } = await params;
  const [me, c] = await Promise.all([requireMe(), get<Ceremony>("ceremony", id)]);
  if (!c) notFound();
  const decide = await canDecide(me, c);
  const open = c.status === "Ouverte";
  const p = progress(c);
  return (
    <>
      <PageHeader
        back={{ href: CEREMONY_PAGE, label: "Cérémonie" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {c.title}
            <Badge tone={open ? "accent" : "neutral"}>{c.status}</Badge>
          </span>
        }
        description={
          <>
            {c.date ? `Le ${showWhen(c.date)}` : `Créée le ${formatDateTime(c.createdAt)}`} · par {c.createdBy} ·{" "}
            <span className="tabular">{c.rows.length} agents, {p.given} / {p.expected} avis, {p.decided} décisions</span>
          </>
        }
        actions={
          decide ? (
            <>
              {open && (
                <ConfirmAction action={refreshCeremony.bind(null, c.id)} label="Ajouter les agents et évaluateurs arrivés depuis la création" className="btn btn-ghost h-9">
                  <RefreshCw aria-hidden className="size-4" /> Mettre à jour l&apos;effectif
                </ConfirmAction>
              )}
              <ConfirmAction action={setCeremonyStatus.bind(null, c.id, open ? "Clôturée" : "Ouverte")} ask={open ? "Clôturer la cérémonie ? Plus personne ne pourra modifier." : undefined} className="btn btn-ghost h-9">
                {open ? "Clôturer" : "Rouvrir"}
              </ConfirmAction>
              <ConfirmAction action={deleteCeremony.bind(null, c.id, true)} ask="Supprimer la fiche ? Une copie reste dans le journal." className="btn btn-danger h-9">
                Supprimer
              </ConfirmAction>
            </>
          ) : undefined
        }
      />
      <Grid c={c} me={me.username} canDecide={decide} grades={GRADES} />
    </>
  );
}
