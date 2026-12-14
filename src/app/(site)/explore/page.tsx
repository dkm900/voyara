import type { Metadata } from "next";
import { Suspense } from "react";
import { ExploreExplorer } from "@/components/explore/ExploreExplorer";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore trips",
  description:
    "Search and filter tour packages and destinations by budget, duration, difficulty, category and more.",
};

export default async function ExplorePage() {
  const [destinations, categories] = await Promise.all([
    prisma.destination.findMany({
      where: { published: true },
      select: {
        slug: true,
        name: true,
        city: true,
        state: true,
        country: true,
        type: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.category.findMany({
      select: { slug: true, name: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const countries = Array.from(new Set(destinations.map((d) => d.country))).sort();

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-night pt-32 pb-24">
          <div className="mx-auto max-w-7xl px-4">
            <div className="skeleton h-12 w-72 rounded-2xl" />
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <div className="skeleton aspect-[16/11] rounded-3xl" />
                  <div className="skeleton h-4 w-2/3 rounded-lg" />
                  <div className="skeleton h-4 w-1/2 rounded-lg" />
                </div>
              ))}
            </div>
          </div>
        </div>
      }
    >
      <ExploreExplorer
        destinations={destinations}
        categories={categories}
        countries={countries}
      />
    </Suspense>
  );
}
