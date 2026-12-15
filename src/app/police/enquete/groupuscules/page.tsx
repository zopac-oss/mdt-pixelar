import type { Metadata } from "next";
import { DemoNotice } from "@/components/DemoNotice";
import Link from "next/link";
import { fullName, getCitizen, groups } from "@/lib/data/demo";
import { Badge, PageHeader } from "@/components/ui";
import { NoticeButton } from "@/components/NoticeButton";

export const metadata: Metadata = { title: "Groupuscules" };

export default function GroupsPage() {
  return (
    <>
      <PageHeader title="Groupuscules" description="Chaque fiche alimente la carte de territoire et la page Drogues." actions={<NoticeButton variant="primary">Créer une fiche</NoticeButton>} />
      <DemoNotice />
      <ul className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {groups.map((g) => (
          <li key={g.id} className="flex flex-col rounded-[var(--radius-lg)] border border-line bg-panel">
            <div className="flex items-center gap-3 border-b border-line px-5 py-4">
              <span className="size-3 rounded-full" style={{ background: g.color }} />
              <h2 className="flex-1 text-[15px] font-semibold">{g.name}</h2>
              <Badge tone={g.danger === "Élevé" ? "danger" : g.danger === "Moyen" ? "warn" : "neutral"}>Danger {g.danger.toLowerCase()}</Badge>
            </div>
            <dl className="divide-y divide-line px-5 text-[13.5px]">
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-text-3">Territoire</dt><dd>{g.zone}</dd></div>
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-text-3">Activité</dt><dd className="text-right">{g.activity}</dd></div>
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-text-3">Drogues</dt><dd>{g.drugs.join(", ")}</dd></div>
            </dl>
            <div className="mt-auto border-t border-line px-5 py-3.5">
              <p className="mb-2 text-[12.5px] text-text-3">Membres identifiés</p>
              {g.members.length ? (
                <ul className="flex flex-wrap gap-2">
                  {g.members.map((m) => {
                    const c = getCitizen(m.citizenId);
                    return c ? (
                      <li key={m.citizenId}>
                        <Link href={`/police/citizens/${c.id}`} className="inline-flex h-7 items-center gap-1.5 rounded-md bg-raised px-2.5 text-[13px] hover:bg-hover">
                          {fullName(c)}
                          <span className="text-text-3">· {m.rank}</span>
                        </Link>
                      </li>
                    ) : null;
                  })}
                </ul>
              ) : (
                <p className="text-[13px] text-text-3">Aucun membre identifié.</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
