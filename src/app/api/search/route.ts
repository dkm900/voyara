import { handleApi, ok } from "@/lib/api";
import { searchSuggestions } from "@/lib/queries";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/search?q=… — navbar / hero search suggestions. */
export const GET = handleApi(async (req) => {
  if (!rateLimit(`search:${clientIp(req)}`, 90)) {
    return ok({ destinations: [], packages: [] });
  }
  const q = new URL(req.url).searchParams.get("q") ?? "";
  const results = await searchSuggestions(q);
  return ok(results);
});
