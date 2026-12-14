import { handleApi, ok, fail, readJson } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/auth/login — credential login. */
export const POST = handleApi(async (req) => {
  const ip = clientIp(req);
  // Shared-IP bucket: behind a proxy many visitors can share one address, so
  // keep this roomy; the per-email bucket below does the real throttling.
  if (!rateLimit(`login:${ip}`, 30)) {
    return fail("Too many login attempts. Please wait a minute.", 429);
  }

  const { email, password } = loginSchema.parse(await readJson(req));
  if (!rateLimit(`login:${ip}:${email.toLowerCase()}`, 12)) {
    return fail("Too many login attempts for this account. Please wait a minute.", 429);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return fail("Incorrect email or password.", 401);
  }
  if (!user.isActive) {
    return fail(
      "This account has been deactivated. Please contact support.",
      403,
    );
  }

  const token = await createSession({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
  });

  return ok({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    /** Same signed JWT as the cookie — lets the client continue without cookies. */
    token,
  });
});
