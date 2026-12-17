"use client";

import { usePathname } from "next/navigation";

/** Pôle d'où l'on imprime : il choisit le tampon et le filigrane du document. */
const POLES: { prefix: string[]; stamp: string; watermark: string }[] = [
  { prefix: ["/police/enquete"], stamp: "tampon-metro", watermark: "filigrane-metro" },
  { prefix: ["/police/traffic"], stamp: "tampon-traffic", watermark: "filigrane-traffic" },
  { prefix: ["/police/academy"], stamp: "tampon-academy", watermark: "filigrane-academy" },
  { prefix: ["/police/division-doj", "/police/procedure-verification"], stamp: "tampon-division-doj", watermark: "filigrane-division-doj" },
  { prefix: ["/police/justice"], stamp: "tampon-tribunal", watermark: "filigrane-doj" },
  { prefix: ["/police/gestion", "/police/contrat", "/police/comptes", "/police/sanctions", "/police/agent-incidents"], stamp: "tampon-command-staff", watermark: "filigrane-command-staff" },
];

export function poleImage(path: string, kind: "stamp" | "watermark") {
  const pole = POLES.find((p) => p.prefix.some((x) => path === x || path.startsWith(x + "/")));
  // Ailleurs : l'image choisie pour le service (Documents imprimés)
  return pole ? `/tampons/${pole[kind]}.svg` : `/api/service-image/${kind}`;
}

/** Tampon ou filigrane du pôle de la page. */
export function PoleImg({ kind, className, src }: { kind: "stamp" | "watermark"; className?: string; /** Image imposée (ex. Tribunal sur un mandat). */ src?: string }) {
  const path = usePathname();
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src || poleImage(path, kind)} alt="" aria-hidden className={className} />;
}
