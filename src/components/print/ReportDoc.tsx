/* Le rapport d'arrestation au format officiel, réutilisé par le dossier d'arrestation. */
import { formatDate, formatDateTime, fullName, getCharge, qualification, sentence, ageAt, REPORT_LABEL, type ArrestReport, type Directory, type Incident, type ReportPhoto } from "@/lib/data";
import { Block, DocBody, DocFooter, DocHeader, IdPhoto, Item, NAVY, Sheet } from "./Sheet";

const money = (n: number) => `${n.toLocaleString("fr-FR")} $`;

export function reportService(r: ArrestReport, dir: Directory) {
  return dir.agent(r.authorId)?.service ?? "LSPD";
}

/** Ce que montre une photo : le rapport en général, ou l'arme ou l'objet saisi visé. */
function photoTarget(r: ArrestReport, target: string) {
  const [kind, i] = target.split(":");
  const n = Number(i);
  if (kind === "weapon" && r.weapons?.[n]) return `Arme ${n + 1} · ${r.weapons[n].type}`;
  if (kind === "seized" && r.seized?.[n]) return `Objet saisi · ${r.seized[n].qty} ${r.seized[n].item}`;
  return "Photo du rapport";
}

/** Ordre à l'impression : photos générales, puis armes, puis objets, chacun dans son ordre. */
const ORDER = (t: string) => (t === "general" ? 0 : t.startsWith("weapon") ? 1 : 2);

export function ReportDoc({ r, dir, incident, now, photos = [], label = "le rapport" }: { r: ArrestReport; dir: Directory; incident: Incident | null; now: string; photos?: ReportPhoto[]; label?: string }) {
  const shots = [...photos].sort((a, b) => ORDER(a.target) - ORDER(b.target) || a.target.localeCompare(b.target, undefined, { numeric: true }) || a.at.localeCompare(b.at));
  const author = dir.agent(r.authorId);
  const service = reportService(r, dir);
  const people = r.citizenIds.map((cid) => dir.citizen(cid)).filter((c) => !!c);
  const s = sentence(r);
  const lines = r.charges.flatMap((c) => {
    const ch = getCharge(c.code);
    return ch ? [{ ...ch, count: c.count }] : [];
  });
  const checked = [...(r.history ?? [])].reverse().find((h) => h.action.startsWith("Validé"));
  // Délit majeur ou crime : validé par la DOJ Division, puis jugé par la Justice
  const toJustice = qualification(r) === "Délit majeur" || qualification(r) === "Crime";
  const judged = !!r.judgement;
  const closedNoCase = r.dojStatus === "Classé sans suite";
  // Jugement : enregistré par le juge (ou, pour les anciens dossiers, par la comparution immédiate)
  const verdict = [...(r.history ?? [])].reverse().find((h) => h.action === "Jugement enregistré" || (!r.requisition && h.action.startsWith("Comparution immédiate :")));
  const name = (id?: string) => (id ? dir.agentName(id) : "Non désigné");
  return (
    <Sheet label={label} className="!px-0 !py-0">
      <DocHeader
        service={service}
        title="Rapport d'Arrestation"
        note={checked ? `Validé par ${dir.agentName(checked.by)}${toJustice ? " (DOJ Division)" : ""} · ${formatDateTime(checked.at)}` : undefined}
        reference={r.number}
        date={`Rédigé le ${formatDateTime(r.createdAt)}`}
      />

      <DocBody>
        <Block title={people.length > 1 ? "Informations des suspects" : "Informations du suspect"}>
          <div className="space-y-4">
            {people.map((c) => (
              <div key={c.id} className="flex gap-4">
                <IdPhoto src={c.photo} />
                <div className="grid flex-1 grid-cols-4 gap-x-4 gap-y-2.5">
                  <Item label="Nom complet">{fullName(c)}</Item>
                  <Item label="Date de naissance">{c.birthDate ? `${formatDate(c.birthDate)} (${ageAt(c.birthDate, now)} ans)` : undefined}</Item>
                  <Item label="Sexe">{c.sex === "Homme" ? "Masculin" : "Féminin"}</Item>
                  <Item label="Ethnie">{c.ethnicity}</Item>
                  <Item label="Téléphone">{c.phone}</Item>
                  <Item label="Emploi">{c.job}</Item>
                  <Item label="Adresse" wide>{c.address}</Item>
                </div>
              </div>
            ))}
            {!people.length && <p className="text-[#777]">Aucun individu renseigné.</p>}
          </div>
        </Block>

        <Block title="Détails de l'arrestation">
          <div className="grid grid-cols-3 gap-x-4 gap-y-2.5">
            <Item label="Date de l'arrestation">{formatDateTime(r.createdAt)}</Item>
            <Item label="Motif de l'incident">{incident?.title ?? r.title}</Item>
            <Item label="Lieu">{incident?.location}</Item>
            <Item label="Officier rédacteur">{author ? `${author.matricule} | ${fullName(author)}` : r.authorId}</Item>
            <Item label={judged ? "Amende retenue" : "Amende (code pénal)"} tone="#c0262d">{money(s.fine)}</Item>
            <Item label={judged ? "Cellule retenue" : "Temps de cellule (code pénal)"} tone="#c05a12">{s.minutes} min</Item>
            <Item label="Agents mobilisés" wide>{r.agentIds.map((a) => dir.agentName(a)).join(", ")}</Item>
            <Item label="Objets saisis" wide>{r.seized?.length ? r.seized.map((z) => `${z.qty} ${z.item}`).join(", ") : "Aucun"}</Item>
          </div>
        </Block>

        <Block title="Qualification des faits">
          <span className="inline-block rounded bg-[#fde8e8] px-2.5 py-1 text-[10.5px] font-semibold text-[#b42318]">{qualification(r)}</span>
        </Block>

        {!!r.weapons?.length && (
          <Block title="Armes saisies">
            <table className="w-full border-collapse text-[10.5px]">
              <thead>
                <tr className="bg-[#f3efe6] text-left text-[8.5px] font-semibold tracking-[0.12em] text-[#8a7d5c]">
                  <th className="px-3 py-1.5">ARME</th>
                  <th className="px-3 py-1.5">NUMÉRO DE SÉRIE</th>
                  <th className="px-3 py-1.5">UTILISÉE</th>
                </tr>
              </thead>
              <tbody>
                {r.weapons.map((w, i) => (
                  <tr key={i} className="bg-[#fbf8f1]">
                    <td className="px-3 py-1.5">{w.type}</td>
                    <td className="px-3 py-1.5 font-mono">{w.serial || "Inconnu"}</td>
                    <td className="px-3 py-1.5">{w.used ? "Oui" : "Non"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Block>
        )}

        <Block title="Chefs d'inculpation" accent="#c0262d">
          <ul className="space-y-1.5">
            {lines.map((l) => (
              <li key={l.code}>
                {l.label}
                {l.count > 1 && ` (x${l.count})`}
                {l.note && <span className="block text-[9px] text-[#888]">{l.note}</span>}
              </li>
            ))}
          </ul>
          {toJustice && !judged && !closedNoCase && (
            <p className="mt-3 rounded border border-[#f2d27a] bg-[#fff8e1] px-3 py-2 font-semibold text-[#7a4b00]">
              {qualification(r)} : le rapport est validé par la DOJ Division, puis transmis à la Justice pour être jugé.
            </p>
          )}
        </Block>

        {toJustice && (
          <Block title="Décision de justice" accent="#d4ad3a">
            <div className="grid grid-cols-3 gap-x-4 gap-y-2.5">
              <Item label="État du dossier">{closedNoCase ? "Classé sans suite" : judged ? "Jugé" : REPORT_LABEL[r.status]}</Item>
              <Item label="Procureur">{name(r.doj?.prosecutor)}</Item>
              <Item label="Juge">{name(r.doj?.judge)}</Item>
              <Item label="Avocat">{name(r.doj?.lawyer)}</Item>
              <Item label="Comparution immédiate">{r.ci ? `Oui · ${dir.agentName(r.ci.by)} · ${formatDateTime(r.ci.at)}` : "Non"}</Item>
              <Item label="Réquisition du procureur">{r.requisition ? `${money(r.requisition.fine)} · ${r.requisition.minutes} min` : "Aucune"}</Item>
            </div>
            {judged ? (
              <div className="mt-4 rounded border border-[#d4ad3a] bg-[#fbf6e6] px-4 py-3">
                <p className="text-[8px] font-semibold tracking-[0.12em] text-[#8a7d5c]">PEINE RETENUE</p>
                <p className="mt-1 text-[14px] font-semibold" style={{ color: NAVY }}>
                  {money(r.judgement!.fine)} d&apos;amende · {r.judgement!.minutes} min de cellule
                </p>
                <p className="mt-1 text-[10px] text-[#555]">
                  Jugé par {verdict ? dir.agentName(verdict.by) : name(r.doj?.judge)}
                  {verdict && ` le ${formatDateTime(verdict.at)}`}
                </p>
                {r.judgement!.note && <p className="mt-2 text-[10.5px] leading-[1.6] whitespace-pre-line">{r.judgement!.note}</p>}
              </div>
            ) : (
              <p className="mt-4 text-[10.5px] text-[#555]">{closedNoCase ? "Le procureur a classé le dossier sans suite." : "En attente du jugement."}</p>
            )}
          </Block>
        )}

        <Block title="Corps du rapport" long>
          <p className="text-[10.5px] leading-[1.6] whitespace-pre-line">{r.facts?.trim() || "Non rédigé."}</p>
        </Block>

        {!!shots.length && (
          <section className="border-b border-[#eceef2] py-5 last:border-0">
            <h3 className="mb-3 border-l-[3px] pl-2 text-[9px] font-semibold tracking-[0.16em]" style={{ borderColor: NAVY, color: NAVY }}>
              {`PHOTOS DU RAPPORT (${shots.length})`}
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {shots.map((p) => (
                <figure key={p.id} className="break-inside-avoid">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.src} alt={p.caption ?? photoTarget(r, p.target)} className="aspect-[4/3] w-full rounded border border-[#e3e5ea] bg-[#f4f5f7] object-cover" />
                  <figcaption className="mt-1 text-[8.5px] leading-snug text-[#555]">
                    <b className="block text-[#222]">{photoTarget(r, p.target)}</b>
                    {p.caption && <span className="block">{p.caption}</span>}
                    <span className="block text-[#999]">{dir.agentName(p.by)} · {formatDateTime(p.at)}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

      </DocBody>
      <DocFooter service={service} reference={r.number} />
    </Sheet>
  );
}
