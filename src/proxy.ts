import { NextResponse, type NextRequest } from "next/server";

/** Cheap early check: no session cookie means go to sign-in. This is only a convenience.
 *  The real check (valid session, role, permission) runs on the server in lib/auth/dal.ts for every page and action. */
export function proxy(request: NextRequest) {
  if (!request.cookies.has("cosiss_session")) {
    const url = new URL("/sign-in", request.url);
    url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/account/:path*", "/admin/:path*", "/builder/:path*", "/site-preview/:path*"] };
