import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

const AUTH_PAGES = new Set(["/sign-in", "/sign-up"]);

const PUBLIC_PREFIXES = [
  "/accept-invitation",
  "/forgot-password",
  "/reset-password",
  "/request-access",
  "/features",
  "/pricing",
  "/about",
  "/contact",
  "/pproperties",
  "/sitemap.xml",
];

function isPublic(pathname: string): boolean {
  if (pathname === "/" || AUTH_PAGES.has(pathname)) return true;
  return PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
}

/**
 * Optimistic session gate: checks only cookie presence for fast redirects.
 * Authoritative auth + RBAC checks live in server layouts and guards
 * (src/lib/auth/session.ts) — never rely on this alone.
 */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = Boolean(getSessionCookie(request));

  // Signed-in users don't need the auth pages.
  if (hasSessionCookie && AUTH_PAGES.has(pathname)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!hasSessionCookie && !isPublic(pathname)) {
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signIn);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except Next internals, static assets, and the auth API.
    "/((?!api/|_next/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
