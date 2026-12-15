/*
  Pages A4 imprimables (rapport, casier). Blanches et noires, quel que soit le thème :
  elles sortent sur papier ou en PDF.
*/
import type { ReactNode } from "react";

export const SERVICE_NAMES: Record<string, string> = {
  LSPD: "Los Santos Police Department",
  BCSO: "Blaine County Sheriff's Office",
};

/** Sceau du service, dessiné (pas d'image) : un cercle, une étoile, le nom autour. */
export function Seal({ service = "LSPD", size = 96, faded = false }: { service?: string; size?: number; faded?: boolean }) {
  const name = (SERVICE_NAMES[service] ?? service).toUpperCase();
  const id = `seal-${service}-${size}`;
  const star = Array.from({ length: 14 }, (_, i) => {
    const r = i % 2 ? 17 : 34;
    const a = (Math.PI / 7) * i - Math.PI / 2;
    return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden style={{ opacity: faded ? 0.08 : 1 }}>
      <defs>
        <path id={id} d="M12,50 a38,38 0 1,1 76,0" />
        <path id={id + "-b"} d="M14.5,50 a35.5,35.5 0 1,0 71,0" />
      </defs>
      <circle cx="50" cy="50" r="48" fill="#c9a24a" />
      <circle cx="50" cy="50" r="45" fill="#f3e6c0" stroke="#8a6a22" strokeWidth="1.2" />
      <circle cx="50" cy="50" r="31" fill="#fbf4df" stroke="#8a6a22" strokeWidth="0.8" />
      <text fontSize={name.length > 26 ? 6.1 : 7} fontWeight="700" letterSpacing="0.4" fill="#4a3810" fontFamily="Arial, sans-serif">
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {name}
        </textPath>
      </text>
      <text fontSize="6" fontWeight="700" letterSpacing="1.2" fill="#4a3810" fontFamily="Arial, sans-serif" dominantBaseline="hanging">
        <textPath href={`#${id}-b`} startOffset="50%" textAnchor="middle">
          ★ SAN ANDREAS ★
        </textPath>
      </text>
      <polygon points={star} fill="#b88a2a" stroke="#6b4e12" strokeWidth="0.8" />
      <circle cx="50" cy="50" r="8" fill="#fbf4df" stroke="#6b4e12" strokeWidth="0.8" />
      <text x="50" y="52.6" fontSize="6.5" fontWeight="800" textAnchor="middle" fill="#4a3810" fontFamily="Arial, sans-serif">
        {service}
      </text>
    </svg>
  );
}

/** Une page A4 (794 × 1123 px à 96 ppp). */
export function Sheet({ children, className = "", label }: { children: ReactNode; className?: string; label: string }) {
  return (
    <div data-sheet={label} className={`sheet relative flex min-h-[1123px] w-[794px] flex-col bg-white px-[56px] py-[48px] text-[11px] leading-snug text-[#111] ${className}`}>
      {children}
    </div>
  );
}

export function SheetHeader({ service, kind, meta }: { service: string; kind: string; meta: [string, string][] }) {
  return (
    <header className="mb-5 flex items-start gap-4 border-b-2 border-[#111] pb-4">
      <Seal service={service} size={64} />
      <div className="flex-1 pt-1">
        <p className="text-[10px] text-[#555]">État de San Andreas</p>
        <p className="text-[17px] font-bold">{SERVICE_NAMES[service] ?? service}</p>
        <p className="text-[11.5px] text-[#444]">{kind}</p>
      </div>
      <table className="border border-[#111] text-[10px]">
        <tbody>
          {meta.map(([k, v]) => (
            <tr key={k} className="border-b border-[#bbb] last:border-0">
              <td className="border-r border-[#bbb] px-2 py-1 text-[#555]">{k}</td>
              <td className="px-2 py-1 text-right font-semibold">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </header>
  );
}

export function Section({ letter, title, children }: { letter: string; title: string; children: ReactNode }) {
  return (
    <section className="mb-4 break-inside-avoid">
      <h3 className="mb-1.5 flex items-center gap-2 text-[12px] font-bold">
        <span className="grid size-[18px] place-items-center bg-[#111] text-[10px] text-white">{letter}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/** Case libellé / valeur d'un formulaire. */
export function Cell({ label, children, className = "" }: { label: string; children?: ReactNode; className?: string }) {
  return (
    <div className={`border border-[#999] px-2 py-1 ${className}`}>
      <p className="text-[8.5px] text-[#666]">{label}</p>
      <p className="min-h-[14px] text-[11px]">{children || "—"}</p>
    </div>
  );
}

export function SheetFooter({ form, page, total }: { form: string; page: number; total: number }) {
  return (
    <footer className="mt-auto flex justify-between border-t border-[#bbb] pt-2 text-[9px] text-[#666]">
      <span>Formulaire {form} · Document interne, ne pas diffuser</span>
      <span>
        Page {page} sur {total}
      </span>
    </footer>
  );
}

export function Signature({ label, name, date }: { label: string; name?: string; date?: string }) {
  return (
    <div className="flex-1 border border-[#999] px-2 pt-1 pb-2">
      <p className="text-[8.5px] text-[#666]">{label}</p>
      <p className="mt-3 h-[28px] font-[cursive] text-[17px] text-[#1b2d6b]">{name}</p>
      <div className="flex justify-between border-t border-[#bbb] pt-1 text-[9px] text-[#555]">
        <span>{name ?? "Nom"}</span>
        <span>{date ?? "Date"}</span>
      </div>
    </div>
  );
}
