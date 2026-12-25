/*
  Documents officiels imprimables (rapport, casier, convocation, dossier).
  Charte du LSPD : le sceau du service, bleu marine et or comme sur l'insigne,
  page blanche pour l'impression et le PDF, quel que soit le thème de l'écran.
*/
import type { ReactNode } from "react";
import { signatureFamily } from "@/lib/signature";
import { PoleImg } from "./PoleImg";

export const NAVY = "#1c2b47";
export const GOLD = "#d4ad3a";

export const SERVICE_NAMES: Record<string, string> = {
  LSPD: "Los Santos Police Department",
  BCSO: "Blaine County Sheriff's Office",
};

/** Sceau du service. Le LSPD a son insigne (ou le logo choisi dans « Documents imprimés ») ; les autres un sceau dessiné. */
export function Seal({ service = "LSPD", size = 96, faded = false }: { service?: string; size?: number; faded?: boolean }) {
  if (service === "LSPD")
    return (
      // Image simple (pas next/image) : elle doit sortir à l'impression et dans la copie en image.
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/api/service-image/logo" alt="" aria-hidden width={size} height={size} style={{ opacity: faded ? 0.07 : 1, objectFit: "contain" }} className="shrink-0" />
    );
  const name = (SERVICE_NAMES[service] ?? service).toUpperCase();
  const id = `seal-${service}-${size}`;
  const star = Array.from({ length: 14 }, (_, i) => {
    const r = i % 2 ? 17 : 34;
    const a = (Math.PI / 7) * i - Math.PI / 2;
    return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden style={{ opacity: faded ? 0.07 : 1 }}>
      <defs>
        <path id={id} d="M12,50 a38,38 0 1,1 76,0" />
        <path id={id + "-b"} d="M14.5,50 a35.5,35.5 0 1,0 71,0" />
      </defs>
      <circle cx="50" cy="50" r="48" fill={GOLD} />
      <circle cx="50" cy="50" r="45" fill={NAVY} />
      <circle cx="50" cy="50" r="31" fill="#24365f" stroke={GOLD} strokeWidth="0.8" />
      <text fontSize={name.length > 26 ? 6.1 : 7} fontWeight="700" letterSpacing="0.4" fill="#fff" fontFamily="Arial, sans-serif">
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {name}
        </textPath>
      </text>
      <text fontSize="6" fontWeight="700" letterSpacing="1.2" fill={GOLD} fontFamily="Arial, sans-serif" dominantBaseline="hanging">
        <textPath href={`#${id}-b`} startOffset="50%" textAnchor="middle">
          ★ SAN ANDREAS ★
        </textPath>
      </text>
      <polygon points={star} fill={GOLD} stroke="#8a6a1a" strokeWidth="0.8" />
      <text x="50" y="52.6" fontSize="6.5" fontWeight="800" textAnchor="middle" fill={NAVY} fontFamily="Arial, sans-serif">
        {service}
      </text>
    </svg>
  );
}

/** Une page A4 (794 × 1123 px à 96 ppp). */
export function Sheet({ children, className = "", label, watermark }: { children: ReactNode; className?: string; label: string; /** Filigrane imposé (par défaut celui du pôle d'où l'on imprime). */ watermark?: string }) {
  return (
    <div data-sheet={label} className={`sheet relative flex min-h-[1123px] w-[794px] flex-col bg-white text-[11px] leading-snug text-[#111] ${className}`}>
      {/* Filigrane du pôle d'où l'on imprime (sinon celui du service, image vide s'il n'y en a pas) */}
      <PoleImg kind="watermark" src={watermark} className="pointer-events-none absolute top-1/2 left-1/2 w-[420px] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-[0.07]" />
      {children}
    </div>
  );
}

/** Page de garde : chemise bleu marine, sceau, titre en or, étiquette du dossier. */
export function Cover({ service, number, kind, subject, form }: { service: string; number: string; kind: string; subject: string; form: string }) {
  return (
    <>
      <div className="absolute top-0 right-[64px] rounded-b-[10px] px-6 py-2 font-mono text-[12px] font-bold" style={{ background: GOLD, color: NAVY }}>
        {number}
      </div>
      <div className="absolute inset-[22px] border" style={{ borderColor: `${GOLD}66` }} />
      <div className="flex flex-1 flex-col items-center justify-center text-center text-white">
        <Seal service={service} size={210} />
        <p className="mt-8 text-[11px] tracking-[0.3em]" style={{ color: GOLD }}>
          ÉTAT DE SAN ANDREAS
        </p>
        <p className="mt-1 text-[26px] font-bold tracking-[0.04em]">{(SERVICE_NAMES[service] ?? service).toUpperCase()}</p>
        <p className="mt-2 text-[14px] text-white/80">{kind}</p>
      </div>
      <div className="relative mx-auto mb-[110px] w-[360px] border-2 bg-white px-6 py-4 text-center" style={{ borderColor: GOLD, color: NAVY }}>
        <p className="font-mono text-[18px] font-bold">{number}</p>
        <p className="mt-1 text-[12px]">{subject}</p>
      </div>
      <p className="relative pb-8 text-center text-[9px] tracking-[0.2em]" style={{ color: GOLD }}>
        FORMULAIRE {form} · DOCUMENT OFFICIEL
      </p>
    </>
  );
}

export const coverClass = "cover-sheet !bg-[#1c2b47] !px-0 !py-0";

/** En-tête d'un document officiel : bande marine et or, sceau, titre, référence. */
export function DocHeader({
  service,
  title,
  note,
  reference,
  date,
}: {
  service: string;
  title: string;
  note?: ReactNode;
  reference: string;
  date: string;
}) {
  return (
    <>
      <div className="h-[6px]" style={{ background: NAVY }} />
      <div className="h-[2px]" style={{ background: GOLD }} />
      <header className="flex items-start gap-4 border-b border-[#e3e5ea] px-[44px] py-6">
        <Seal service={service} size={64} />
        <div className="flex-1">
          <p className="text-[9px] font-semibold tracking-[0.22em]" style={{ color: NAVY }}>
            {(SERVICE_NAMES[service] ?? service).toUpperCase()}
          </p>
          <p className="text-[19px] font-bold" style={{ color: NAVY }}>
            {title} <span className="text-[11px] font-semibold text-[#8a7a45]">{service}</span>
          </p>
          {note && <p className="text-[9.5px] text-[#555]">{note}</p>}
          <p className="text-[10px] text-[#777]">Service de police de San Andreas — Document officiel</p>
        </div>
        <div className="text-right">
          <p className="text-[8px] font-semibold tracking-[0.18em] text-[#888]">N° DE RÉFÉRENCE</p>
          <p className="mt-1 rounded border px-3 py-1 font-mono text-[11px] font-semibold" style={{ borderColor: GOLD, color: NAVY, background: "#fbf7ea" }}>
            {reference}
          </p>
          <p className="mt-1 text-[9px] text-[#888]">{date}</p>
        </div>
      </header>
    </>
  );
}

/** Corps du document, entre l'en-tête et le pied de page. */
export function DocBody({ children }: { children: ReactNode }) {
  return <div className="doc-body flex-1 px-[44px]">{children}</div>;
}

/** Bloc titré du document (« INFORMATIONS DU SUSPECT »…). */
/** `long` : le bloc peut se couper d'une page à l'autre (texte du rapport, longues listes). */
export function Block({ title, accent = NAVY, long, children }: { title: string; accent?: string; long?: boolean; children: ReactNode }) {
  return (
    <section className={`${long ? "" : "break-inside-avoid "}border-b border-[#eceef2] py-5 last:border-0`}>
      <h3 className="mb-3 break-after-avoid border-l-[3px] pl-2 text-[9px] font-semibold tracking-[0.16em]" style={{ borderColor: accent, color: NAVY }}>
        {title.toUpperCase()}
      </h3>
      {children}
    </section>
  );
}

/** Libellé et valeur. */
export function Item({ label, children, tone, wide }: { label: string; children?: ReactNode; tone?: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-full" : undefined}>
      <p className="text-[8px] font-semibold tracking-[0.12em] text-[#999]">{label.toUpperCase()}</p>
      <p className="mt-0.5 text-[11px]" style={tone ? { color: tone, fontWeight: 600 } : undefined}>
        {children || "N/A"}
      </p>
    </div>
  );
}

/** Photo d'identité (ou cadre vide). */
export function IdPhoto({ src, w = 60, h = 72 }: { src?: string; w?: number; h?: number }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" style={{ width: w, height: h }} className="shrink-0 rounded object-cover" />
  ) : (
    <span style={{ width: w, height: h }} className="grid shrink-0 place-items-center rounded bg-[#eef0f3] text-[9px] text-[#999]">
      Photo
    </span>
  );
}

export function DocFooter({ service, reference }: { service: string; reference: string }) {
  return (
    <footer className="mt-6 break-inside-avoid border-t-2 px-[44px] py-4 text-center" style={{ borderColor: GOLD }}>
      <p className="text-[9px] font-semibold tracking-[0.2em]" style={{ color: NAVY }}>
        SERVICE DE POLICE DE SAN ANDREAS
      </p>
      <p className="mt-0.5 text-[8.5px] text-[#888]">
        {SERVICE_NAMES[service] ?? service} · Document officiel · REF : {reference}
      </p>
    </footer>
  );
}

/** Cadre de signature ; `font` : police choisie par l'agent dans son profil. */
export function Signature({ label, name, date, font, stamp }: { label: string; name?: string; date?: string; font?: string; /** Tampon posé à côté (par défaut celui du pôle d'où l'on imprime ; "" : aucun). */ stamp?: string }) {
  return (
    <div className="relative flex-1 rounded border border-[#d5d8de] px-3 pt-1.5 pb-2">
      {/* Tampon du service à côté d'une signature (image vide s'il n'y en a pas) */}
      {/* Pas de mode de fusion : à l'export PDF il fait passer le tampon en image grossière */}
      {name && stamp !== "" && <PoleImg kind="stamp" src={stamp} className="pointer-events-none absolute top-0.5 right-16 h-[62px] w-[62px] rotate-[-8deg] object-contain opacity-90" />}
      <p className="text-[8px] font-semibold tracking-[0.12em] text-[#999]">{label.toUpperCase()}</p>
      <p className="mt-2 h-[28px] overflow-hidden text-[19px] leading-[28px] whitespace-nowrap" style={{ color: NAVY, fontFamily: signatureFamily(font) }}>
        {name}
      </p>
      <div className="flex justify-between border-t border-[#e3e5ea] pt-1 text-[9px] text-[#555]">
        <span>{name ?? "Nom"}</span>
        <span>{date ?? "Date"}</span>
      </div>
    </div>
  );
}
