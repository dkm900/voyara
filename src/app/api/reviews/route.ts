import { handleApi, ok, fail, readJson } from "@/lib/api";
import { reviewSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/reviews — submit a review.
 * Eligibility: the user must hold a CONFIRMED/COMPLETED booking for the
 * package (or a booking for the destination's package) — one review per
 * target, enforced by unique constraints.
 */
export const POST = handleApi(async (req) => {
  const user = await requireUser();
  if (!rateLimit(`review:${user.id}`, 10)) {
    return fail("You are submitting reviews too quickly.", 429);
  }
  const input = reviewSchema.parse(await readJson(req));

  let packageId: string | null = null;
  let destId: string | null = null;

  if (input.packageSlug) {
    const pkg = await prisma.tourPackage.findUnique({
      where: { slug: input.packageSlug },
      select: { id: true, destinationId: true, name: true },
    });
    if (!pkg) return fail("Package not found.", 404);
    packageId = pkg.id;
    // allow the destination field to accompany a package review
    if (!input.destinationSlug) destId = null;
  } else if (input.destinationSlug) {
    const dest = await prisma.destination.findUnique({
      where: { slug: input.destinationSlug },
      select: { id: true },
    });
    if (!dest) return fail("Destination not found.", 404);
    destId = dest.id;
  }

  // eligibility — a completed/confirmed trip for this package
  if (packageId) {
    const eligible = await prisma.booking.findFirst({
      where: {
        userId: user.id,
        packageId,
        status: { in: ["CONFIRMED", "COMPLETED"] },
      },
      select: { id: true },
    });
    if (!eligible && user.role !== "ADMIN") {
      return fail(
        "Only travellers who have taken this trip can review it.",
        403,
      );
    }
  } else if (destId && user.role !== "ADMIN") {
    const eligible = await prisma.booking.findFirst({
      where: {
        userId: user.id,
        package: { destinationId: destId },
        status: { in: ["CONFIRMED", "COMPLETED"] },
      },
      select: { id: true },
    });
    if (!eligible) {
      return fail("Only travellers who have visited this destination can review it.", 403);
    }
  }

  const dupWhere = packageId
    ? { userId_packageId: { userId: user.id, packageId } }
    : { userId_destId: { userId: user.id, destId: destId! } };
  const existing = await prisma.review.findUnique({ where: dupWhere as never });
  if (existing) {
    return fail("You have already reviewed this. Edit your existing review instead.", 409);
  }

  const review = await prisma.review.create({
    data: {
      userId: user.id,
      packageId,
      destId,
      rating: input.rating,
      title: input.title,
      comment: input.comment,
      status: "PENDING", // awaiting admin moderation
    },
  });

  return ok({ review: { id: review.id, status: review.status } }, { status: 201 });
});

/** GET /api/reviews — reviews written by the current user. */
export const GET = handleApi(async () => {
  const user = await requireUser();
  const reviews = await prisma.review.findMany({
    where: { userId: user.id },
    include: {
      package: { select: { name: true, slug: true } },
      dest: { select: { name: true, slug: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return ok({
    items: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      status: r.status,
      isSample: r.isSample,
      createdAt: r.createdAt.toISOString(),
      target: r.package?.name ?? r.dest?.name ?? "—",
      targetSlug: r.package?.slug ?? r.dest?.slug ?? "",
      targetType: r.package ? "package" : "destination",
    })),
  });
});
