import type { Metadata } from "next";
import Link from "next/link";
import { MapPinned } from "lucide-react";
import { listDestinations, type DestinationFilters } from "@/lib/queries";
import { DestinationCard } from "@/components/cards/DestinationCard";
import { EmptyState } from "@/components/ui/Card";
import { SortSelect } from "@/components/ui/SortSelect";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Destinations",
  description:
    "Browse Voyara's curated destinations — mountains, beaches, heritage cities and islands across India and the world.",
};

const TYPES = [
  { value: "", label: "All" },
  { value: "BEACH", label: "Beaches" },
  { value: "MOUNTAIN", label: "Mountains" },
  { value: "HILL_STATION", label: "Hill stations" },
  { value: "HERITAGE", label: "Heritage" },
  { value: "ADVENTURE", label: "Adventure" },
  { value: "CULTURAL", label: "Cultural" },
  { value: "ISLAND", label: "Islands" },
  { value: "WILDLIFE", label: "Wildlife" },
  { value: "CITY", label: "Cities" },
];

const SORTS = [
  { value: "popular", label: "Most popular" },
  { value: "rating", label: "Top rated" },
  { value: "price_asc", label: "Price: low → high" },
  { value: "price_desc", label: "Price: high → low" },
  { value: "az", label: "A – Z" },
];

export default async function DestinationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const type = typeof sp.type === "string" ? sp.type : "";
  const sort = typeof sp.sort === "string" ? sp.sort : "popular";

  const items = await listDestinations({
    type: type || undefined,
    sort: sort as DestinationFilters["sort"],
  });

  const qs = (next: Record<string, string>) => {
    const p = new URLSearchParams();
    const merged = { type, sort, ...next };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `?${s}` : "";
  };

  return (
    <div className="min-h-screen bg-night pt-32 pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* editorial header */}
        <div className="mb-10 max-w-3xl">
          <p className="eyebrow mb-3 text-coral-dark">The atlas</p>
          <h1 className="display text-[clamp(2.4rem,5.5vw,4rem)] font-semibold text-paper">
            Destinations worth
            <span className="italic text-coral-dark"> the detour.</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted md:text-lg">
            Twelve places we know street by street — each with packages,
            seasons and honest advice attached.
          </p>
        </div>

        {/* filter chips */}
        <div className="mb-8 flex flex-wrap items-center gap-2">
          {TYPES.map((t) => (
            <Link
              key={t.value}
              href={`/destinations${qs({ type: t.value })}`}
              className={cn(
                "rounded-full border px-4 py-2 text-xs font-bold tracking-wide transition",
                type === t.value
                  ? "border-line bg-surface text-paper"
                  : "border-line/12 bg-surface text-muted hover:border-line/40 hover:text-paper",
              )}
            >
              {t.label}
            </Link>
          ))}
          <div className="ml-auto">
            <SortSelect
              value={sort}
              options={SORTS}
              basePath="/destinations"
              params={{ type, sort }}
              defaultSort="popular"
            />
          </div>
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={<MapPinned className="h-8 w-8" />}
            title="No destinations in this category"
            description="Try another category — or clear the filter to see everything."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((d, i) => (
              <DestinationCard key={d.id} dest={d} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
