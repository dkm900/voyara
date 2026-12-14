import { handleApi, ok, fail, readJson } from "@/lib/api";
import { newsletterSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/newsletter — subscribe (idempotent). */
export const POST = handleApi(async (req) => {
  if (!rateLimit(`newsletter:${clientIp(req)}`, 10)) {
    return fail("Too many attempts. Please try again later.", 429);
  }
  const { email } = newsletterSchema.parse(await readJson(req));
  await prisma.newsletterSubscriber.upsert({
    where: { email },
    update: {},
    create: { email },
  });
  return ok({ subscribed: true });
});
