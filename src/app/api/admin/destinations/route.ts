import { handleApi, ok, fail, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { destinationInputSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/destinations — full list incl. unpublished. */
export const GET = handleApi(async () => {
  await requireAdmin();
  const items = await prisma.destination.findMany({
    include: { images: { orderBy: { sortOrder: "asc" } }, _count: { select: { packages: true } } },
    orderBy: { createdAt: "desc" },
  });
  return ok({
    items: items.map((d) => ({
      id: d.id,
      name: d.name,
      slug: d.slug,
      city: d.city,
      state: d.state,
      country: d.country,
      type: d.type,
      priceFrom: d.priceFrom,
      featured: d.featured,
      published: d.published,
      rating: d.rating,
      reviewCount: d.reviewCount,
      packageCount: d._count.packages,
      image: d.images[0]?.url ?? "",
    })),
  });
});

/** POST /api/admin/destinations — create. */
export const POST = handleApi(async (req) => {
  await requireAdmin();
  const input = destinationInputSchema.parse(await readJson(req));

  const clash = await prisma.destination.findUnique({ where: { slug: input.slug } });
  if (clash) return fail("A destination with that slug already exists.", 409);

  const dest = await prisma.destination.create({
    data: {
      name: input.name,
      slug: input.slug,
      tagline: input.tagline,
      city: input.city,
      state: input.state,
      country: input.country,
      latitude: input.latitude,
      longitude: input.longitude,
      description: input.description,
      overview: input.overview,
      bestTimeToVisit: input.bestTimeToVisit,
      thingsToDo: input.thingsToDo,
      attractions: input.attractions,
      travelInfo: input.travelInfo,
      priceFrom: input.priceFrom,
      type: input.type,
      tags: input.tags,
      featured: input.featured,
      published: input.published,
      images: {
        create: input.images.map((img, i) => ({
          url: img.url,
          alt: img.alt ?? `${input.name}`,
          sortOrder: i,
        })),
      },
    },
  });
  return ok({ destination: { id: dest.id, slug: dest.slug } }, { status: 201 });
});
