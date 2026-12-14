import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { env } from "./env";
import { ApiError } from "./api";

export const SESSION_COOKIE = "voyara_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
  phone?: string | null;
  avatarUrl?: string | null;
};

function secretKey() {
  return new TextEncoder().encode(env.authSecret);
}

/* ----------------------------- passwords ------------------------------ */

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/* ------------------------------ session ------------------------------- */

/**
 * Creates the session cookie and RETURNS the signed token.
 * The token is also embedded in post-login URLs (`?t=`) by the client so the
 * app keeps working where cookies are unavailable (previews embedded in a
 * cross-site iframe, proxies that drop Set-Cookie, blocked third-party
 * cookies). See `src/middleware.ts`.
 */
export async function createSession(user: SessionUser): Promise<string> {
  const token = await new SignJWT({
    name: user.name,
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS)
    .sign(secretKey());

  const store = await cookies();
  // Secure must match the scheme the BROWSER sees: trust the proxy's
  // x-forwarded-proto when present, otherwise fall back to NODE_ENV.
  const hdrs = await headers();
  const proto = hdrs.get("x-forwarded-proto")?.split(",")[0].trim();
  const secure = proto ? proto === "https" : env.isProduction;
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    // HTTPS: SameSite=None + Partitioned (CHIPS) so the cookie also works when
    // the preview is embedded in a cross-site iframe with 3rd-party cookies
    // blocked. Plain HTTP (local dev): SameSite=Lax.
    sameSite: secure ? "none" : "lax",
    secure,
    ...(secure ? { partitioned: true } : {}),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export type VerifiedSession = {
  userId: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
};

/** Verifies the signed session cookie (no DB hit). */
export async function getSession(): Promise<VerifiedSession | null> {
  try {
    const store = await cookies();
    // Token sources, in order: session cookie → Authorization: Bearer (client
    // fetches) → x-session-token (injected by middleware from ?t= on page
    // loads). Any valid token authenticates — possession of the signed JWT is
    // the credential in all three channels.
    let token = store.get(SESSION_COOKIE)?.value;
    if (!token) {
      const hdrs = await headers();
      const auth = hdrs.get("authorization");
      if (auth?.startsWith("Bearer ")) token = auth.slice(7);
      if (!token) token = hdrs.get("x-session-token") ?? undefined;
    }
    if (!token) return null;
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.sub) return null;
    return {
      userId: payload.sub,
      name: String(payload.name ?? ""),
      email: String(payload.email ?? ""),
      role: payload.role === "ADMIN" ? "ADMIN" : "CUSTOMER",
    };
  } catch {
    return null;
  }
}

/** Loads the full user record for the session, verifying it is still active. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      avatarUrl: true,
      isActive: true,
    },
  });
  if (!user || !user.isActive) return null;
  return user;
}

/** Requires any signed-in, active user. Throws 401 otherwise. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new ApiError("You need to sign in to continue.", 401);
  return user;
}

/** Requires an administrator. Throws 401/403 otherwise. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    throw new ApiError("Administrator access required.", 403);
  }
  return user;
}
