import { handleApi, ok } from "@/lib/api";
import { listDestinations, type DestinationFilters } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/destinations — filtered/sorted destination list. */
export const GET = handleApi(async (req) => {
  const url = new URL(req.url);
  const p = url.searchParams;
  const filters: DestinationFilters = {
    q: p.get("q") ?? undefined,
    type: p.get("type") ?? undefined,
    country: p.get("country") ?? undefined,
    state: p.get("state") ?? undefined,
    sort: (p.get("sort") as DestinationFilters["sort"]) ?? undefined,
  };
  const items = await listDestinations(filters);
  return ok({ items, total: items.length });
});
