import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

/**
 * Session continuity middleware.
 *
 * The app may be viewed from contexts where cookies do not survive (preview
 * embedded in a cross-site iframe, proxies that drop Set-Cookie, browsers
 * blocking third-party cookies). The client therefore appends the signed
 * session JWT as `?t=` on post-login and in-app navigations. This middleware:
 *
 *  1. verifies `?t=` and injects it as the `x-session-token` request header
 *     so server components / route handlers authenticate without a cookie;
 *  2. best-effort sets the session cookie on the response (CHIPS/partitioned
 *     over HTTPS) so browsers that DO store cookies fall back to pure-cookie
 *     behaviour on subsequent requests.
 *
 * An invalid/expired `t` is ignored — the request proceeds unauthenticated
 * and the usual login redirects apply.
 */

const COOKIE = "voyara_session";
const TTL_SECONDS = 60 * 60 * 24 * 7;

export async function middleware(req: NextRequest) {
  const t = req.nextUrl.searchParams.get("t");
  if (t) {
    try {
      const secret = new TextEncoder().encode(process.env.AUTH_SECRET ?? "");
      if (secret.length >= 16) {
        await jwtVerify(t, secret);

        const requestHeaders = new Headers(req.headers);
        requestHeaders.set("x-session-token", t);
        const res = NextResponse.next({
          request: { headers: requestHeaders },
        });

        const proto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim();
        const secure = proto
          ? proto === "https"
          : process.env.NODE_ENV === "production";
        res.cookies.set(COOKIE, t, {
          httpOnly: true,
          sameSite: secure ? "none" : "lax",
          secure,
          ...(secure ? { partitioned: true } : {}),
          path: "/",
          maxAge: TTL_SECONDS,
        });
        return res;
      }
    } catch {
      // invalid token — fall through unauthenticated
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|images/).*)"],
};
