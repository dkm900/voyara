import { handleApi, ok, fail, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { packageInputSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/packages — full list incl. unpublished. */
export const GET = handleApi(async () => {
  await requireAdmin();
  const items = await prisma.tourPackage.findMany({
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      destination: { select: { name: true, slug: true } },
      category: { select: { name: true } },
      _count: { select: { bookings: true, dates: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return ok({
    items: items.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      destinationName: p.destination.name,
      categoryName: p.category.name,
      pricePerPerson: p.pricePerPerson,
      durationDays: p.durationDays,
      difficulty: p.difficulty,
      seatsTotal: p.seatsTotal,
      featured: p.featured,
      published: p.published,
      rating: p.rating,
      reviewCount: p.reviewCount,
      bookingCount: p._count.bookings,
      dateCount: p._count.dates,
      image: p.images[0]?.url ?? "",
    })),
  });
});

/** POST /api/admin/packages — create with itinerary + travel dates. */
export const POST = handleApi(async (req) => {
  await requireAdmin();
  const input = packageInputSchema.parse(await readJson(req));

  const clash = await prisma.tourPackage.findUnique({ where: { slug: input.slug } });
  if (clash) return fail("A package with that slug already exists.", 409);

  const [dest, cat] = await Promise.all([
    prisma.destination.findUnique({ where: { id: input.destinationId } }),
    prisma.category.findUnique({ where: { id: input.categoryId } }),
  ]);
  if (!dest) return fail("Destination not found.", 404);
  if (!cat) return fail("Category not found.", 404);

  const pkg = await prisma.$transaction(async (tx) => {
    const row = await tx.tourPackage.create({
      data: {
        name: input.name,
        slug: input.slug,
        destinationId: input.destinationId,
        categoryId: input.categoryId,
        shortDescription: input.shortDescription,
        description: input.description,
        pricePerPerson: input.pricePerPerson,
        originalPrice: input.originalPrice ?? null,
        childPrice: input.childPrice ?? null,
        durationDays: input.durationDays,
        durationNights: input.durationNights ?? null,
        difficulty: input.difficulty,
        travelStyle: input.travelStyle ?? null,
        includes: input.includes,
        excludes: input.excludes,
        accommodation: input.accommodation,
        cancellationPolicy: input.cancellationPolicy,
        minTravellers: input.minTravellers,
        maxTravellers: input.maxTravellers ?? null,
        seatsTotal: input.seatsTotal,
        featured: input.featured,
        published: input.published,
        images: {
          create: input.images.map((img, i) => ({
            url: img.url,
            alt: img.alt ?? input.name,
            sortOrder: i,
          })),
        },
        itinerary: {
          create: input.itinerary.map((d) => ({
            dayNumber: d.dayNumber,
            title: d.title,
            description: d.description,
            meals: d.meals ?? "",
            stay: d.stay ?? "",
          })),
        },
        dates: {
          create: input.dates.map((d) => ({
            date: new Date(d.date),
            seatsTotal: d.seatsTotal,
            priceOverride: d.priceOverride ?? null,
          })),
        },
      },
    });
    return row;
  });

  return ok({ package: { id: pkg.id, slug: pkg.slug } }, { status: 201 });
});
