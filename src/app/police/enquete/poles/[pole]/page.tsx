import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Hash } from "lucide-react";
import { listAgents } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { PageHeader, Panel } from "@/components/ui";
import { cn } from "@/lib/cn";
import Loading from "../../../loading";
import { ChatBox } from "@/app/police/justice/tchat/ChatBox";
import { PLATOONS, POLE_ROOMS, inPlatoon, platoonsFor } from "../platoons";
import { poleMessages } from "../messages";
import { postPoleMessage } from "../actions";

export const metadata: Metadata = { title: "Pôle de la Metropolitan Division" };

async function Pole({ params, searchParams }: PageProps<"/police/enquete/poles/[pole]">) {
  const [{ pole }, { salon }, me] = await Promise.all([params, searchParams, requireMe()]);
  const p = PLATOONS.find((x) => x.slug === pole);
  if (!p) notFound();
  if (!inPlatoon(me, p))
    return (
      <>
        <PageHeader title={p.role} />
        <p className="card p-6 text-[14px] text-text-2">Ce pôle est réservé aux agents qui ont le rôle « {p.role} ».</p>
      </>
    );
  const room = POLE_ROOMS.find((r) => r.id === salon) ?? POLE_ROOMS[0];
  const channel = `${p.slug}:${room.id}`;
  const [messages, agents] = await Promise.all([poleMessages(me, channel), listAgents()]);
  const members = agents.filter((a) => a.profile?.roles.includes(p.role) && a.status === "Actif");
  const others = platoonsFor(me).filter((x) => x.slug !== p.slug);
  return (
    <>
      <PageHeader title={`${p.role} · ${p.unit}`} description={`Mission : ${p.mission} Salons lus seulement par les membres du pôle.`} />
      {others.length > 0 && (
        <nav aria-label="Mes autres pôles" className="mb-4 flex flex-wrap gap-2 text-[13px]">
          <span className="self-center text-text-3">Mes autres pôles :</span>
          {others.map((o) => <Link key={o.slug} href={`/police/enquete/poles/${o.slug}`} className="rounded-full border border-line px-3 py-1 hover:border-line-strong hover:bg-raised">{o.role}</Link>)}
        </nav>
      )}
      <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)_260px]">
        <nav aria-label="Salons du pôle" className="flex gap-1 overflow-x-auto lg:flex-col">
          {POLE_ROOMS.map((r) => (
            <Link key={r.id} href={`?salon=${r.id}`} aria-current={r.id === room.id ? "page" : undefined}
              className={cn("flex shrink-0 items-start gap-2 rounded-md px-3 py-2 transition-colors duration-150", r.id === room.id ? "bg-accent-soft text-text" : "text-text-2 hover:bg-raised hover:text-text")}>
              <Hash size={15} className="mt-0.5 shrink-0" aria-hidden />
              <span>
                <span className="block text-[13.5px] font-medium">{r.label}</span>
                <span className="block text-[11.5px] text-text-3 max-lg:hidden">{r.hint}</span>
              </span>
            </Link>
          ))}
        </nav>
        <ChatBox key={channel} channel={channel} label={`${p.role} · ${room.label}`} initial={messages} feed="/api/metro-chat" post={postPoleMessage} />
        <div className="grid content-start gap-4">
          <Panel title="Hiérarchie du pôle">
            <ol className="space-y-1.5 px-5 py-4 text-[13px]">
              {p.ranks.map((r, i) => <li key={r} className="flex gap-2"><span className="tabular text-text-3">{i + 1}.</span>{r}</li>)}
            </ol>
          </Panel>
          <Panel title={`Membres (${members.length})`}>
            {members.length ? (
              <ul className="divide-y divide-line">
                {members.map((a) => <li key={a.id} className="px-5 py-2 text-[13px]"><Link href={`/police/organization/agents/${a.id}`} className="hover:text-accent-ink">{a.matricule} | {a.firstName} {a.lastName}</Link></li>)}
              </ul>
            ) : <p className="px-5 py-4 text-[13px] text-text-3">Aucun agent n&apos;a encore ce rôle.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function PolePage(props: PageProps<"/police/enquete/poles/[pole]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Pole {...props} />
    </Suspense>
  );
}
