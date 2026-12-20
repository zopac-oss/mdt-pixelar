import { Bomb, Dog, Search, Shield, ShieldCheck, Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { poleColor } from "./poles/platoons";

const ICONS = { b: Shield, c: Search, d: Bomb, k9: Dog, h: ShieldCheck, command: Star } as const;

/** Pictogramme d'un pôle (comme sur l'organigramme), dans la couleur du pôle. */
export function PoleIcon({ slug, size = 40, className }: { slug: string; size?: number; className?: string }) {
  const Icon = ICONS[slug as keyof typeof ICONS] ?? Shield;
  const c = slug === "command" ? "#d4ad3a" : poleColor(slug);
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-lg border", className)} style={{ width: size, height: size, color: c, background: `${c}1f`, borderColor: `${c}66` }}>
      <Icon aria-hidden style={{ width: size * 0.5, height: size * 0.5 }} />
    </span>
  );
}
