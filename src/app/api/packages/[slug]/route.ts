import { handleApi, fail, ok } from "@/lib/api";
import { getPackageDetail, getSimilarPackages } from "@/lib/queries";
import { prisma } from "@/lib/db";
import { computePricing, adultUnitPrice, childUnitPrice } from "@/lib/pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/packages/[slug] — detail + reviews + similar + live price quote. */
export const GET = handleApi(async (_req, ctx: { params: Promise<{ slug: string }> }) => {
  const { slug } = await ctx.params;
  const pkg = await getPackageDetail(slug);
  if (!pkg) return fail("Package not found.", 404);

  const [similar, reviews] = await Promise.all([
    getSimilarPackages(pkg.id, pkg.destinationId),
    prisma.review.findMany({
      where: { packageId: pkg.id, status: "APPROVED" },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  // Live quote for 2 adults so the UI can show a real, server-computed total.
  const quote = computePricing({
    perAdult: adultUnitPrice({ pricePerPerson: pkg.pricePerPerson }),
    perChild: childUnitPrice(pkg.pricePerPerson, pkg.childPrice),
    adults: 2,
    children: 0,
  });

  return ok({
    package: pkg,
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
    quote,
  });
});
