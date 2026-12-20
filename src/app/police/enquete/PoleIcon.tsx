import { Bomb, Dog, Search, Shield, ShieldCheck, Star } from "lucide-react";
import { cn } from "@/lib/cn";

const ICONS = { b: Shield, c: Search, d: Bomb, k9: Dog, h: ShieldCheck, command: Star } as const;

/** Pictogramme d'un pôle (comme sur l'organigramme), dans le bleu du MDT. */
export function PoleIcon({ slug, size = 40, className }: { slug: string; size?: number; className?: string }) {
  const Icon = ICONS[slug as keyof typeof ICONS] ?? Shield;
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-lg border border-line-strong bg-accent-soft text-accent", className)} style={{ width: size, height: size }}>
      <Icon aria-hidden style={{ width: size * 0.5, height: size * 0.5 }} />
    </span>
  );
}
