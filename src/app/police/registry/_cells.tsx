import Link from "next/link";
import { fullName, getCitizen } from "@/lib/data";

/** Lien vers le dossier d'un citoyen, au-dessus du lien de ligne. */
export function CitizenLink({ id }: { id?: string }) {
  const c = id ? getCitizen(id) : undefined;
  if (!c) return <span className="text-text-3">—</span>;
  return (
    <Link href={`/police/citizens/${c.id}`} className="relative z-[1] text-text underline-offset-4 hover:underline">
      {fullName(c)}
    </Link>
  );
}

export function Plate({ children }: { children: string }) {
  return <span className="rounded border border-line-strong bg-raised px-2 py-0.5 font-mono text-[12.5px] tracking-wider text-text">{children}</span>;
}
