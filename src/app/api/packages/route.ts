import { handleApi, ok } from "@/lib/api";
import { listPackages, type PackageFilters } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/packages — filtered, sorted, paginated package search. */
export const GET = handleApi(async (req) => {
  const p = new URL(req.url).searchParams;
  const int = (key: string) => {
    const v = p.get(key);
    if (v == null || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };

  const filters: PackageFilters = {
    q: p.get("q") ?? undefined,
    destination: p.get("destination") ?? undefined,
    city: p.get("city") ?? undefined,
    state: p.get("state") ?? undefined,
    country: p.get("country") ?? undefined,
    type: p.get("type") ?? undefined,
    category: p.get("category") ?? undefined,
    difficulty: p.get("difficulty") ?? undefined,
    travelStyle: p.get("travelStyle") ?? undefined,
    minPrice: int("minPrice"),
    maxPrice: int("maxPrice"),
    duration: p.get("duration") ?? undefined,
    travellers: int("travellers"),
    sort: (p.get("sort") as PackageFilters["sort"]) ?? undefined,
  };

  const result = await listPackages(filters, {
    page: int("page") ?? 1,
    pageSize: int("pageSize") ?? 12,
  });

  return ok(result);
});
