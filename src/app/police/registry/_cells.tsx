import Link from "next/link";

/** Lien vers le dossier d'un citoyen, au-dessus du lien de ligne. */
export function CitizenLink({ id, name, link = true }: { id?: string; name?: string; link?: boolean }) {
  if (!id || !name) return <span className="text-text-3">—</span>;
  if (!link) return <span>{name}</span>;
  return (
    <Link href={`/police/citizens/${id}`} className="relative z-[1] text-text underline-offset-4 hover:underline">
      {name}
    </Link>
  );
}

/** Plaque de San Andreas en miniature : bandeau du soleil couchant, numéro en blanc. */
export function Plate({ children }: { children: string }) {
  return (
    <span className="relative inline-flex h-[30px] min-w-[92px] flex-col items-center justify-end overflow-hidden rounded-[5px] border border-[#3a3f52] bg-[#14172a] px-2 pb-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
      <span aria-hidden className="absolute inset-x-0 top-0 h-[9px] bg-[repeating-linear-gradient(180deg,#ff5f8a_0_1.5px,transparent_1.5px_3px)] opacity-80" />
      <span aria-hidden className="absolute top-[0.5px] text-[6.5px] leading-none font-semibold italic text-[#ffd1dc]">San Andreas</span>
      <span className="font-mono text-[12.5px] leading-none font-bold tracking-[0.12em] text-white">{children}</span>
    </span>
  );
}

/** Bouton d'impression d'une entrée de registre (PDF). */
export function PrintLink({ href }: { href: string }) {
  return (
    <a href={href} aria-label="Imprimer ou PDF" title="Imprimer ou PDF" className="ml-auto grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
      <PrinterIcon />
    </a>
  );
}
function PrinterIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <path d="M6 9V2h12v7" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}
