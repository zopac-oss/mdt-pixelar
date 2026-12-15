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
