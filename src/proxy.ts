import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verify } from "@/lib/auth";

/** Sans session valide, on renvoie vers la page de connexion. */
export function proxy(request: NextRequest) {
  const s = verify<{ exp: number }>(request.cookies.get(SESSION_COOKIE)?.value);
  if (!s || s.exp < Date.now()) {
    const url = new URL("/connexion", request.url);
    url.searchParams.set("retour", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/police/:path*", "/api/search"],
};
