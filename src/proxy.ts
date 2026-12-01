import { NextResponse, type NextRequest } from "next/server";
import { findSiteByHost, getDefaultSite } from "@/lib/sites";

/**
 * Host allowlist (PRD SITE-1): requests for hosts not listed in SITES are
 * redirected to the default site instead of being served (prevents
 * host-header injection into links, emails and OAuth callbacks).
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get("host");
  if (findSiteByHost(host)) return NextResponse.next();

  const target = new URL(request.nextUrl.pathname + request.nextUrl.search, getDefaultSite().origin);
  return NextResponse.redirect(target, 308);
}

export const config = {
  // Health checks hit the app directly (127.0.0.1:3000) and must not redirect.
  matcher: ["/((?!api/health|_next/static|_next/image|favicon.ico).*)"],
};
