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

export function Plate({ children }: { children: string }) {
  return <span className="rounded border border-line-strong bg-raised px-2 py-0.5 font-mono text-[12.5px] tracking-wider text-text">{children}</span>;
}
