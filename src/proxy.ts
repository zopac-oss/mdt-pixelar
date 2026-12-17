import { NextResponse, type NextRequest } from "next/server";
import { secretReady, SESSION_COOKIE, verify } from "@/lib/auth";
import { blockedPages, gradeOf, LOCKED_PAGES, maintenance, passesMaintenance } from "@/lib/service";

const under = (path: string, href: string) => path === href || path.startsWith(href + "/");

/** Sans session valide, on renvoie vers la page de connexion. Une page fermée au grade de l'agent est refusée. */
export async function proxy(request: NextRequest) {
  const s = secretReady() ? verify<{ exp: number; username?: string; grade?: string }>(request.cookies.get(SESSION_COOKIE)?.value) : null;
  if (!s || s.exp < Date.now()) {
    const url = new URL("/connexion", request.url);
    url.searchParams.set("retour", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  const path = request.nextUrl.pathname;
  // Maintenance : tout le monde vers la page d'attente, sauf le commandement qui prépare la remise en route
  const m = await maintenance().catch(() => null);
  if (m?.on && s.username && !passesMaintenance(await gradeOf(s.username, s.grade).catch(() => s.grade))) {
    if (path.startsWith("/api/")) return new NextResponse(null, { status: 503 });
    return NextResponse.redirect(new URL("/maintenance", request.url));
  }
  if (path.startsWith("/police/") && s.username && !LOCKED_PAGES.some((h) => under(path, h))) {
    const blocked = await blockedPages().catch(() => ({}) as Record<string, string[]>);
    const grade = Object.keys(blocked).length ? await gradeOf(s.username, s.grade).catch(() => s.grade) : undefined;
    const closed = (grade && blocked[grade]) || [];
    if (closed.some((h) => under(path, h))) return NextResponse.redirect(new URL("/police/acces-refuse", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/police/:path*", "/api/search", "/api/notices", "/api/doj-chat", "/api/photo/:path*", "/api/service-image/:path*"],
};
