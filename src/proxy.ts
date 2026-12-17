import { NextResponse, type NextRequest } from "next/server";
import { secretReady, SESSION_COOKIE, verify } from "@/lib/auth";
import { NAV } from "@/lib/nav";
import { agentInfo, LOCKED_PAGES, maintenance, OPEN_GROUPS, pageOf, passesMaintenance, permRules, ruleOf, signedContracts } from "@/lib/service";

const HREFS = NAV.flatMap((g) => g.items.map((i) => i.href));
const ALWAYS_OPEN = new Set([...LOCKED_PAGES, ...NAV.filter((g) => OPEN_GROUPS.includes(g.key)).flatMap((g) => g.items.map((i) => i.href))]);

/**
 * Avant chaque page : session valide, maintenance, contrat de travail signé, droits du grade (voir, utiliser).
 * L'adresse demandée est passée aux pages (en-tête x-mdt-path) pour les autorisations données par le commandement.
 */
export async function proxy(request: NextRequest) {
  const s = secretReady() ? verify<{ exp: number; username?: string; grade?: string }>(request.cookies.get(SESSION_COOKIE)?.value) : null;
  if (!s || s.exp < Date.now()) {
    const url = new URL("/connexion", request.url);
    url.searchParams.set("retour", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  const path = request.nextUrl.pathname;
  const refuse = (to: string) => (path.startsWith("/api/") ? new NextResponse(null, { status: 403 }) : NextResponse.redirect(new URL(to, request.url)));
  const info = s.username ? await agentInfo(s.username, s.grade).catch(() => ({ grade: s.grade, roles: [] as string[] })) : { grade: s.grade, roles: [] };

  const m = await maintenance().catch(() => null);
  if (m?.on && !passesMaintenance(info)) return refuse("/maintenance");

  // Première connexion : le contrat de travail avant tout le reste (le Captain le signe comme employeur)
  if (s.username && info.grade !== "Captain" && path.startsWith("/police/") && !path.startsWith("/police/contrat")) {
    const signed = await signedContracts().catch(() => null);
    if (signed && !signed.has(s.username)) return refuse("/police/contrat");
  }

  const page = path.startsWith("/police/") ? pageOf(path, HREFS) : undefined;
  if (page) {
    const rules = await permRules().catch(() => ({}));
    if (!ALWAYS_OPEN.has(page) && ruleOf(rules, info.grade, page, "view") === 0) return refuse("/police/acces-refuse");
    if (/\/imprimer(\/|$)/.test(path) && ruleOf(rules, info.grade, page, "use") === 0) return refuse("/police/acces-refuse");
  }
  const headers = new Headers(request.headers);
  headers.set("x-mdt-path", path);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/police/:path*", "/api/search", "/api/notices", "/api/doj-chat", "/api/photo/:path*", "/api/service-image/:path*"],
};
