import { handleApi, fail, ok } from "@/lib/api";
import { getDestinationDetail, getSimilarDestinations, packageToCard } from "@/lib/queries";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/destinations/[slug] — full detail + reviews + packages. */
export const GET = handleApi(async (_req, ctx: { params: Promise<{ slug: string }> }) => {
  const { slug } = await ctx.params;
  const destination = await getDestinationDetail(slug);
  if (!destination) return fail("Destination not found.", 404);

  const [packages, similar, reviews] = await Promise.all([
    prisma.tourPackage.findMany({
      where: { published: true, destinationId: destination.id },
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        destination: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
        category: true,
      },
      orderBy: [{ featured: "desc" }, { rating: "desc" }],
    }),
    getSimilarDestinations(destination.id, destination.type),
    prisma.review.findMany({
      where: { destId: destination.id, status: "APPROVED" },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return ok({
    destination,
    packages: packages.map(packageToCard),
    similar,
    reviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      isSample: r.isSample,
      createdAt: r.createdAt.toISOString(),
      author: r.user.name,
    })),
  });
});
