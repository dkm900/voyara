import { handleApi, ok, fail, readJson } from "@/lib/api";
import { registerSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/auth/register — create an account and start a session. */
export const POST = handleApi(async (req) => {
  if (!rateLimit(`register:${clientIp(req)}`, 10)) {
    return fail("Too many attempts. Please wait a minute and try again.", 429);
  }
  const input = registerSchema.parse(await readJson(req));

  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });
  if (existing) {
    return fail("An account with this email already exists.", 409, [
      { field: "email", message: "This email is already registered" },
    ]);
  }

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      phone: input.phone,
      role: "CUSTOMER",
    },
    select: { id: true, name: true, email: true, role: true },
  });

  const token = await createSession(user);
  return ok({ user, token }, { status: 201 });
});
