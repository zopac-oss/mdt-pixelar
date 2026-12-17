import { NextResponse, type NextRequest } from "next/server";
import { secretReady, SESSION_COOKIE, verify } from "@/lib/auth";

/** Sans session valide, on renvoie vers la page de connexion. */
export function proxy(request: NextRequest) {
  const s = secretReady() ? verify<{ exp: number }>(request.cookies.get(SESSION_COOKIE)?.value) : null;
  if (!s || s.exp < Date.now()) {
    const url = new URL("/connexion", request.url);
    url.searchParams.set("retour", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/police/:path*", "/api/search", "/api/photo/:path*"],
};
