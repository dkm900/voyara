import type { Metadata } from "next";
import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { listPackages, type PackageFilters } from "@/lib/queries";
import { PackageCard } from "@/components/cards/PackageCard";
import { EmptyState } from "@/components/ui/Card";
import { SortSelect } from "@/components/ui/SortSelect";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tour packages",
  description:
    "Curated tour packages with day-wise itineraries, live seat availability and transparent pricing.",
};

const SORTS = [
  { value: "popular", label: "Most popular" },
  { value: "rating", label: "Top rated" },
  { value: "price_asc", label: "Price: low → high" },
  { value: "price_desc", label: "Price: high → low" },
  { value: "duration", label: "Shortest first" },
  { value: "newest", label: "Newest" },
];

export default async function PackagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const category = str("category");
  const sort = str("sort") || "popular";
  const page = Math.max(1, Number(str("page") || 1));

  const [result, categories] = await Promise.all([
    listPackages(
      {
        category: category || undefined,
        sort: sort as PackageFilters["sort"],
        q: str("q") || undefined,
      },
      { page, pageSize: 12 },
    ),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);

  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams();
    const merged = { category, sort, ...next };
    for (const [k, v] of Object.entries(merged)) if (v && !(k === "sort" && v === "popular")) p.set(k, v);
    const s = p.toString();
    return `/packages${s ? `?${s}` : ""}`;
  };

  return (
    <div className="min-h-screen bg-night pt-32 pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-3xl">
          <p className="eyebrow mb-3 text-coral-dark">Curated trips</p>
          <h1 className="display text-[clamp(2.4rem,5.5vw,4rem)] font-semibold text-paper">
            Tour packages with
            <span className="italic text-coral-dark"> nothing hidden.</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted md:text-lg">
            Day-wise itineraries, real seat counts and all-in pricing — pick a
            trip and everything else is handled.
          </p>
        </div>

        {/* category chips + sort */}
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <Link
            href={href({ category: "" })}
            className={cn(
              "rounded-full border px-4 py-2 text-xs font-bold tracking-wide transition",
              !category
                ? "border-line bg-surface text-paper"
                : "border-line/12 bg-surface text-muted hover:border-line/40 hover:text-paper",
            )}
          >
            All trips
          </Link>
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={href({ category: c.slug })}
              className={cn(
                "rounded-full border px-4 py-2 text-xs font-bold tracking-wide transition",
                category === c.slug
                  ? "border-line bg-surface text-paper"
                  : "border-line/12 bg-surface text-muted hover:border-line/40 hover:text-paper",
              )}
            >
              {c.name}
            </Link>
          ))}
          <div className="ml-auto">
            <SortSelect
              value={sort}
              options={SORTS}
              basePath="/packages"
              params={{ category, sort }}
              defaultSort="popular"
            />
          </div>
        </div>

        {result.items.length === 0 ? (
          <EmptyState
            icon={<PackageSearch className="h-8 w-8" />}
            title="No packages in this category"
            description="Pick another category or clear the filters to see all trips."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {result.items.map((p, i) => (
                <PackageCard key={p.id} pkg={p} index={i} />
              ))}
            </div>

            {result.totalPages > 1 && (
              <div className="mt-12 flex items-center justify-center gap-3">
                <Link
                  href={href({ page: String(Math.max(1, page - 1)) })}
                  className={cn(
                    "rounded-full border border-line/20 px-5 py-2.5 text-sm font-semibold transition",
                    page <= 1
                      ? "pointer-events-none opacity-40"
                      : "hover:bg-surface hover:text-paper",
                  )}
                >
                  Previous
                </Link>
                <span className="text-sm text-muted">
                  Page <b className="text-paper">{result.page}</b> of{" "}
                  {result.totalPages} · {result.total} trips
                </span>
                <Link
                  href={href({ page: String(page + 1) })}
                  className={cn(
                    "rounded-full border border-line/20 px-5 py-2.5 text-sm font-semibold transition",
                    page >= result.totalPages
                      ? "pointer-events-none opacity-40"
                      : "hover:bg-surface hover:text-paper",
                  )}
                >
                  Next
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
