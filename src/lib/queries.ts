import "server-only";
import { prisma } from "./db";
import type { DestinationCard, DestinationDetail, PackageCard, PackageDetail, Paginated } from "@/types";
import type { Prisma } from "@/generated/prisma/client";

/* ------------------------------------------------------------------ */
/* mappers                                                             */
/* ------------------------------------------------------------------ */

type DestRow = Prisma.DestinationGetPayload<{ include: { images: true } }>;
type PkgRow = Prisma.TourPackageGetPayload<{
  include: {
    images: true;
    destination: { include: { images: true } };
    category: true;
  };
}>;

export function destinationToCard(row: DestRow): DestinationCard {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    tagline: row.tagline,
    city: row.city,
    state: row.state,
    country: row.country,
    priceFrom: row.priceFrom,
    type: row.type,
    rating: row.rating,
    reviewCount: row.reviewCount,
    featured: row.featured,
    tags: row.tags,
    image: row.images[0]?.url ?? "",
  };
}

export function destinationToDetail(row: DestRow): DestinationDetail {
  return {
    ...destinationToCard(row),
    description: row.description,
    overview: row.overview,
    bestTimeToVisit: row.bestTimeToVisit,
    thingsToDo: row.thingsToDo,
    attractions: (row.attractions ?? []) as Array<{ name: string; note?: string }>,
    travelInfo: row.travelInfo as DestinationDetail["travelInfo"],
    latitude: row.latitude,
    longitude: row.longitude,
    images: row.images.sort((a, b) => a.sortOrder - b.sortOrder).map((i) => i.url),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function packageToCard(row: PkgRow): PackageCard {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    destinationName: row.destination.name,
    destinationSlug: row.destination.slug,
    destinationCity: row.destination.city,
    destinationCountry: row.destination.country,
    categoryName: row.category.name,
    categorySlug: row.category.slug,
    shortDescription: row.shortDescription,
    pricePerPerson: row.pricePerPerson,
    originalPrice: row.originalPrice,
    durationDays: row.durationDays,
    durationNights: row.durationNights,
    difficulty: row.difficulty,
    travelStyle: row.travelStyle,
    seatsTotal: row.seatsTotal,
    rating: row.rating,
    reviewCount: row.reviewCount,
    featured: row.featured,
    image: row.images[0]?.url ?? "",
  };
}

const pkgInclude = {
  images: { orderBy: { sortOrder: "asc" as const } },
  destination: { include: { images: { orderBy: { sortOrder: "asc" as const } } } },
  category: true,
} satisfies Prisma.TourPackageInclude;

/* ------------------------------------------------------------------ */
/* destinations                                                        */
/* ------------------------------------------------------------------ */

export type DestinationFilters = {
  q?: string;
  type?: string;
  country?: string;
  state?: string;
  sort?: "popular" | "rating" | "price_asc" | "price_desc" | "az";
};

export async function listDestinations(
  filters: DestinationFilters = {},
): Promise<DestinationCard[]> {
  const where: Prisma.DestinationWhereInput = {
    published: true,
    ...(filters.q
      ? {
          OR: [
            { name: { contains: filters.q, mode: "insensitive" } },
            { city: { contains: filters.q, mode: "insensitive" } },
            { state: { contains: filters.q, mode: "insensitive" } },
            { country: { contains: filters.q, mode: "insensitive" } },
            { tags: { has: filters.q.toLowerCase() } },
          ],
        }
      : {}),
    ...(filters.type ? { type: filters.type as never } : {}),
    ...(filters.country ? { country: { equals: filters.country, mode: "insensitive" } } : {}),
    ...(filters.state ? { state: { equals: filters.state, mode: "insensitive" } } : {}),
  };

  const orderBy: Prisma.DestinationOrderByWithRelationInput[] =
    filters.sort === "price_asc"
      ? [{ priceFrom: "asc" }]
      : filters.sort === "price_desc"
        ? [{ priceFrom: "desc" }]
        : filters.sort === "az"
          ? [{ name: "asc" }]
          : filters.sort === "rating"
            ? [{ rating: "desc" }, { reviewCount: "desc" }]
            : [{ featured: "desc" }, { reviewCount: "desc" }, { rating: "desc" }];

  const rows = await prisma.destination.findMany({
    where,
    orderBy,
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });
  return rows.map(destinationToCard);
}

export async function getDestinationDetail(slug: string) {
  const row = await prisma.destination.findUnique({
    where: { slug },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });
  if (!row || !row.published) return null;
  return destinationToDetail(row);
}

export async function getSimilarDestinations(
  id: string,
  type: string,
  limit = 3,
): Promise<DestinationCard[]> {
  const rows = await prisma.destination.findMany({
    where: { published: true, id: { not: id }, OR: [{ type: type as never }, { country: { not: "" } }] },
    include: { images: { orderBy: { sortOrder: "asc" } } },
    orderBy: [{ featured: "desc" }, { rating: "desc" }],
    take: limit + 4,
  });
  const exact = rows.filter((r) => r.type === (type as never)).slice(0, limit);
  const filler = rows.filter((r) => r.type !== (type as never)).slice(0, limit - exact.length);
  return [...exact, ...filler].map(destinationToCard);
}

/* ------------------------------------------------------------------ */
/* packages                                                            */
/* ------------------------------------------------------------------ */

export type PackageFilters = {
  q?: string;
  destination?: string;
  city?: string;
  state?: string;
  country?: string;
  type?: string; // destination type
  category?: string; // category slug
  difficulty?: string;
  travelStyle?: string;
  minPrice?: number;
  maxPrice?: number;
  duration?: string; // "short" | "week" | "long"
  travellers?: number;
  sort?: "popular" | "rating" | "price_asc" | "price_desc" | "duration" | "newest";
};

function durationRange(bucket?: string): { gte?: number; lte?: number } {
  switch (bucket) {
    case "short":
      return { lte: 3 };
    case "week":
      return { gte: 4, lte: 7 };
    case "long":
      return { gte: 8 };
    default:
      return {};
  }
}

export async function listPackages(
  filters: PackageFilters = {},
  opts: { page?: number; pageSize?: number } = {},
): Promise<Paginated<PackageCard>> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, opts.pageSize ?? 12));

  const where: Prisma.TourPackageWhereInput = {
    published: true,
    ...(filters.q
      ? {
          OR: [
            { name: { contains: filters.q, mode: "insensitive" } },
            { shortDescription: { contains: filters.q, mode: "insensitive" } },
            { destination: { name: { contains: filters.q, mode: "insensitive" } } },
            { destination: { city: { contains: filters.q, mode: "insensitive" } } },
          ],
        }
      : {}),
    ...(filters.destination
      ? { destination: { slug: filters.destination } }
      : {}),
    ...(filters.city
      ? { destination: { city: { equals: filters.city, mode: "insensitive" } } }
      : {}),
    ...(filters.state
      ? { destination: { state: { equals: filters.state, mode: "insensitive" } } }
      : {}),
    ...(filters.country
      ? { destination: { country: { equals: filters.country, mode: "insensitive" } } }
      : {}),
    ...(filters.type ? { destination: { type: filters.type as never } } : {}),
    ...(filters.category ? { category: { slug: filters.category } } : {}),
    ...(filters.difficulty ? { difficulty: filters.difficulty as never } : {}),
    ...(filters.travelStyle ? { travelStyle: filters.travelStyle as never } : {}),
    ...(filters.minPrice != null || filters.maxPrice != null
      ? {
          pricePerPerson: {
            ...(filters.minPrice != null ? { gte: filters.minPrice } : {}),
            ...(filters.maxPrice != null ? { lte: filters.maxPrice } : {}),
          },
        }
      : {}),
    ...(durationRange(filters.duration).gte != null ||
    durationRange(filters.duration).lte != null
      ? {
          durationDays: {
            ...durationRange(filters.duration),
          },
        }
      : {}),
    ...(filters.travellers
      ? {
          dates: {
            some: {
              active: true,
              // arithmetic across columns isn't expressible in Prisma —
              // seat availability is verified precisely at booking time.
              seatsBooked: { lt: 999 },
            },
          },
        }
      : {}),
  };

  const orderBy: Prisma.TourPackageOrderByWithRelationInput[] =
    filters.sort === "price_asc"
      ? [{ pricePerPerson: "asc" }]
      : filters.sort === "price_desc"
        ? [{ pricePerPerson: "desc" }]
        : filters.sort === "rating"
          ? [{ rating: "desc" }, { reviewCount: "desc" }]
          : filters.sort === "duration"
            ? [{ durationDays: "asc" }]
            : filters.sort === "newest"
              ? [{ createdAt: "desc" }]
              : [{ featured: "desc" }, { reviewCount: "desc" }, { rating: "desc" }];

  // Fetch candidates (light include) — dataset scale is small; seat filtering
  // happens below in JS, then we paginate.
  const rows = await prisma.tourPackage.findMany({
    where,
    orderBy,
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      destination: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
      category: true,
      dates: { where: { active: true }, select: { seatsTotal: true, seatsBooked: true, date: true } },
    },
  });

  const now = new Date();
  let cards = rows
    .filter((r) => r.dates.some((d) => d.date > now && d.seatsTotal - d.seatsBooked > 0))
    .map((r) => packageToCard(r as unknown as PkgRow));

  if (filters.travellers && filters.travellers > 0) {
    cards = cards.filter((c) => {
      const row = rows.find((r) => r.id === c.id);
      if (!row) return false;
      return row.dates.some(
        (d) => d.date > now && d.seatsTotal - d.seatsBooked >= filters.travellers!,
      );
    });
  }

  const total = cards.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const items = cards.slice((page - 1) * pageSize, page * pageSize);
  return { items, total, page, pageSize, totalPages };
}

export async function getPackageDetail(slug: string): Promise<PackageDetail | null> {
  const row = await prisma.tourPackage.findUnique({
    where: { slug },
    include: {
      ...pkgInclude,
      itinerary: { orderBy: { dayNumber: "asc" } },
      dates: {
        where: { active: true, date: { gte: new Date() } },
        orderBy: { date: "asc" },
      },
    },
  });
  if (!row || !row.published) return null;

  return {
    ...packageToCard(row),
    description: row.description,
    accommodation: row.accommodation,
    cancellationPolicy: row.cancellationPolicy,
    includes: row.includes,
    excludes: row.excludes,
    minTravellers: row.minTravellers,
    maxTravellers: row.maxTravellers,
    childPrice: row.childPrice,
    images: row.images.map((i) => i.url),
    itinerary: row.itinerary.map((d) => ({
      dayNumber: d.dayNumber,
      title: d.title,
      description: d.description,
      meals: d.meals,
      stay: d.stay,
    })),
    dates: row.dates.map((d) => ({
      id: d.id,
      date: d.date.toISOString(),
      seatsTotal: d.seatsTotal,
      seatsBooked: d.seatsBooked,
      priceOverride: d.priceOverride,
      seatsLeft: Math.max(0, d.seatsTotal - d.seatsBooked),
    })),
    destinationId: row.destination.id,
    destinationSlug: row.destination.slug,
    destinationLatitude: row.destination.latitude,
    destinationLongitude: row.destination.longitude,
    destinationDescription: row.destination.overview,
    destinationImages: row.destination.images.map((i) => i.url),
  };
}

export async function getSimilarPackages(
  packageId: string,
  destinationId: string,
  limit = 3,
): Promise<PackageCard[]> {
  const rows = await prisma.tourPackage.findMany({
    where: {
      published: true,
      id: { not: packageId },
      OR: [{ destinationId }, { categoryId: { not: "" } }],
    },
    include: pkgInclude,
    orderBy: [{ featured: "desc" }, { rating: "desc" }],
    take: limit + 6,
  });
  const sameDest = rows.filter((r) => r.destinationId === destinationId);
  const others = rows.filter((r) => r.destinationId !== destinationId);
  return [...sameDest, ...others].slice(0, limit).map(packageToCard);
}

/* ------------------------------------------------------------------ */
/* search suggestions (navbar)                                         */
/* ------------------------------------------------------------------ */

export async function searchSuggestions(q: string) {
  const term = q.trim();
  if (term.length < 2) return { destinations: [], packages: [] };

  const [destinations, packages] = await Promise.all([
    prisma.destination.findMany({
      where: {
        published: true,
        OR: [
          { name: { contains: term, mode: "insensitive" } },
          { city: { contains: term, mode: "insensitive" } },
          { state: { contains: term, mode: "insensitive" } },
        ],
      },
      include: { images: { take: 1, orderBy: { sortOrder: "asc" } } },
      take: 5,
    }),
    prisma.tourPackage.findMany({
      where: {
        published: true,
        OR: [
          { name: { contains: term, mode: "insensitive" } },
          { shortDescription: { contains: term, mode: "insensitive" } },
        ],
      },
      include: { images: { take: 1, orderBy: { sortOrder: "asc" } } },
      take: 5,
    }),
  ]);

  return {
    destinations: destinations.map((d) => ({
      name: d.name,
      slug: d.slug,
      meta: `${d.city}, ${d.country}`,
      image: d.images[0]?.url ?? "",
    })),
    packages: packages.map((p) => ({
      name: p.name,
      slug: p.slug,
      meta: `from ₹${p.pricePerPerson.toLocaleString("en-IN")}`,
      image: p.images[0]?.url ?? "",
    })),
  };
}

/* ------------------------------------------------------------------ */
/* aggregates                                                          */
/* ------------------------------------------------------------------ */

export async function getHomeStats() {
  const [destinations, packages, travellers, reviews] = await Promise.all([
    prisma.destination.count({ where: { published: true } }),
    prisma.tourPackage.count({ where: { published: true } }),
    prisma.traveller.count(),
    prisma.review.count({ where: { status: "APPROVED" } }),
  ]);
  return { destinations, packages, travellers, reviews };
}

/** Featured rows for the home page. */
export async function getHomeData() {
  const [destinations, packages, categories] = await Promise.all([
    prisma.destination.findMany({
      where: { published: true, featured: true },
      include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
      orderBy: { reviewCount: "desc" },
      take: 6,
    }),
    prisma.tourPackage.findMany({
      where: { published: true },
      include: pkgInclude,
      orderBy: [{ featured: "desc" }, { reviewCount: "desc" }, { rating: "desc" }],
      take: 6,
    }),
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { packages: { where: { published: true } } } } },
    }),
  ]);

  return {
    destinations: destinations.map(destinationToCard),
    packages: packages.map(packageToCard),
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      icon: c.icon,
      count: c._count.packages,
    })),
  };
}
