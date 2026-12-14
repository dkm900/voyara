import { handleApi, ok, readJson } from "@/lib/api";
import { contactSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/contact — validate and acknowledge a message.
 * (Demo build: messages are acknowledged but not persisted to an inbox.)
 */
export const POST = handleApi(async (req) => {
  if (!rateLimit(`contact:${clientIp(req)}`, 8)) {
    return ok({ received: true, throttled: true });
  }
  const input = contactSchema.parse(await readJson(req));
  console.log("[contact]", input.email, "—", input.subject);
  return ok({ received: true });
});
