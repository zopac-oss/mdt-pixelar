import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatDate, formatDateTime, getFile } from "@/lib/data";
import { getMe } from "@/lib/me";
import { BackLink } from "@/components/ui";
import { PrintViewer } from "@/components/print/PrintViewer";
import { discordDoc } from "@/lib/webhooks";
import { Block, DocBody, Item, NAVY, Sheet } from "@/components/print/Sheet";
import { canOpenFile } from "../../../model";
import { raidAuto } from "../../../raid-data";
import { RAID_SECTIONS, type RaidAuto } from "../../../raid";

const RED = "#c62828";

export async function generateMetadata({ params }: PageProps<"/police/enquete/dossiers/[id]/descente/imprimer">): Promise<Metadata> {
  const f = await getFile((await params).id);
  return { title: { absolute: f ? `Dossier d'enquête - Metropolitan Division - ${f.raid?.fields.target ?? f.name}` : "Dossier d'enquête" } };
}

const Arrow = ({ children }: { children: React.ReactNode }) => <p className="text-[11px] leading-relaxed">⇒ {children}</p>;
const Text = ({ v }: { v?: string }) =>
  v ? (
    <div className="space-y-0.5">
      {v.split("\n").map((l, i) => (l.trim() ? <Arrow key={i}>{l.replace(/^[\s⇒=>]+/, "")}</Arrow> : <br key={i} />))}
    </div>
  ) : (
    <Arrow>N/A</Arrow>
  );

/** Impression du dossier d'enquête et de descente, sous le logo de la Metropolitan Division. */
export default async function PrintRaidPage({ params }: PageProps<"/police/enquete/dossiers/[id]/descente/imprimer">) {
  const { id } = await params;
  const [file, me] = await Promise.all([getFile(id), getMe()]);
  if (!file || !canOpenFile(me, file)) notFound();
  const auto = await raidAuto(file);
  const f = file.raid?.fields ?? {};
  const target = f.target ?? auto.group?.name ?? file.name;
  const date = f.date ?? formatDate(new Date().toISOString()).replace(/\//g, " / ");
  const reference = `MD-${file.id.slice(0, 8).toUpperCase()}`;
  const list = (items: React.ReactNode[]) => (items.length ? <div className="space-y-0.5">{items.map((x, i) => <Arrow key={i}>{x}</Arrow>)}</div> : <Arrow>N/A</Arrow>);

  const autos: Record<RaidAuto, React.ReactNode> = {
    rico: (
      <div className="mt-3 space-y-1.5 text-[11px] leading-relaxed">
        <p>
          ⇒ La loi RICO (<i>Racketeer Influenced and Corrupt Organizations Act</i>) est une loi fédérale américaine adoptée en 1970 pour lutter contre le crime organisé. Elle permet de poursuivre les chefs d&apos;une organisation criminelle pour les crimes commis par leurs subordonnés, s&apos;il existe un réseau et une suite d&apos;infractions liées.
        </p>
        <p>Cette loi est donc applicable sur l&apos;ensemble des groupuscules suivants :</p>
        <p className="pl-4 font-semibold">• {auto.group?.name ?? target}</p>
      </div>
    ),
    incidents: list(auto.incidents.map((i) => `${i.title}${i.closed ? " (clôturé)" : ""}`)),
    vehicles: null,
    people: list(auto.people.map((p) => p.name)),
    photos: auto.photos.length ? (
      <div className="grid grid-cols-4 gap-2">
        {auto.photos.slice(0, 24).map((p) => (
          <figure key={p.id} className="break-inside-avoid">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.data} alt="" className="aspect-square w-full rounded object-cover" />
            {p.title && <figcaption className="mt-0.5 truncate text-[9px] text-[#555]">{p.title}</figcaption>}
          </figure>
        ))}
      </div>
    ) : (
      <Arrow>N/A</Arrow>
    ),
    documents: list(auto.documents.map((d) => `${d.title} (${d.category})`)),
    records: list(auto.records.map((r) => `Casier judiciaire de ${r.name} : ${r.count ? `${r.count} condamnation${r.count > 1 ? "s" : ""}` : "vierge"}`)),
    statements: auto.statements.length ? (
      <div className="space-y-2">
        {auto.statements.map((s) => (
          <div key={s.id}>
            <p className="text-[11px] font-semibold">⇒ {s.who} · {formatDateTime(s.date)}</p>
            <p className="pl-4 text-[10.5px] whitespace-pre-line text-[#333]">{s.summary}</p>
          </div>
        ))}
      </div>
    ) : (
      <Arrow>N/A</Arrow>
    ),
    articles: list(auto.articles.map((a) => (a.charge ? `${a.charge.ref ?? a.charge.code} - ${a.charge.label}${a.count > 1 ? ` x${a.count}` : ""}` : a.line))),
  };

  const check = (k: string) => (f[k] ? "X" : "—");

  return (
    <>
      <BackLink href={`/police/enquete/dossiers/${file.id}/descente`} className="no-print">Dossier de descente</BackLink>
      <PrintViewer discord={await discordDoc({ hook: "case", title: `Dossier d'enquête · ${target}`, subject: target, reference, path: `/police/enquete/dossiers/${file.id}` })} fileName={`Dossier d'enquête - Metropolitan Division - ${target}`} title="Imprimer le dossier d'enquête et de descente" pages={["le dossier"]} description="Toutes les rubriques du modèle de la Metropolitan Division, avec les éléments du dossier.">
        <Sheet label="le dossier">
          <div className="h-[6px]" style={{ background: NAVY }} />
          <div className="h-[2px]" style={{ background: RED }} />
          <header className="flex flex-col items-center px-[44px] pt-8 pb-6 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/metro.png" alt="" width={150} height={150} />
            <p className="mt-4 text-[9px] font-semibold tracking-[0.25em]" style={{ color: NAVY }}>
              LOS SANTOS POLICE DEPARTMENT · METROPOLITAN DIVISION
            </p>
            <h1 className="mt-2 text-[22px] font-bold tracking-[0.02em]" style={{ color: NAVY }}>
              {(f.title ?? "Dossier d'enquête et de descente").toUpperCase()}
            </h1>
            <p className="mt-2 text-[26px] font-extrabold" style={{ color: RED }}>{target}</p>
            <p className="mt-2 text-[12px] font-semibold">DATE : {date}</p>
            <p className="mt-1 font-mono text-[10px] text-[#777]">REF : {reference}</p>
          </header>
          <DocBody>
            {RAID_SECTIONS.map((s) => {
              const fields = s.fields;
              const checks = fields.filter((x) => x.type === "check");
              const texts = fields.filter((x) => x.type === "text");
              const areas = fields.filter((x) => x.type === "area");
              return (
                <Block key={s.title} title={s.title} accent={RED} long>
                  {s.note && !fields.length && <Arrow>{s.note}</Arrow>}
                  {(texts.length > 0 || checks.length > 0) && (
                    <div className="mb-2 grid grid-cols-3 gap-x-4 gap-y-2.5">
                      {texts.map((x) => <Item key={x.key} label={x.label}>{f[x.key]}</Item>)}
                      {checks.map((x) => <Item key={x.key} label={x.label}>{check(x.key)}</Item>)}
                    </div>
                  )}
                  {s.auto === "vehicles" ? (
                    list([...auto.vehicles, ...(f.vehicles ? f.vehicles.split("\n").filter((l) => l.trim()) : [])])
                  ) : (
                    <>
                      {areas.map((x) => (
                        <div key={x.key} className={areas.length > 1 ? "mb-2" : undefined}>
                          {areas.length > 1 && <p className="mb-0.5 text-[8px] font-semibold tracking-[0.12em] text-[#999]">{x.label.toUpperCase()}</p>}
                          <Text v={f[x.key]} />
                        </div>
                      ))}
                      {s.auto && autos[s.auto]}
                    </>
                  )}
                </Block>
              );
            })}
          </DocBody>
          <footer className="mt-6 border-t-2 px-[44px] py-4 text-center" style={{ borderColor: RED }}>
            <p className="text-[9px] font-semibold tracking-[0.2em]" style={{ color: NAVY }}>METROPOLITAN DIVISION · CAN DO, WILL DO</p>
            <p className="mt-0.5 text-[8.5px] text-[#888]">
              Los Santos Police Department · Document confidentiel · REF : {reference}
              {file.raid && ` · Rédigé par ${auto.dir.agentName(file.raid.updatedBy)}`}
            </p>
          </footer>
        </Sheet>
      </PrintViewer>
    </>
  );
}
