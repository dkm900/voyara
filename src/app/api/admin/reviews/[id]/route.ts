import { handleApi, ok, fail, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { reviewModerationSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Recompute denormalised rating columns for a target. */
async function recompute(target: { packageId?: string | null; destId?: string | null }) {
  if (target.packageId) {
    const agg = await prisma.review.aggregate({
      where: { packageId: target.packageId, status: "APPROVED" },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.tourPackage.update({
      where: { id: target.packageId },
      data: {
        rating: Math.round((agg._avg.rating ?? 0) * 10) / 10,
        reviewCount: agg._count,
      },
    });
  }
  if (target.destId) {
    const agg = await prisma.review.aggregate({
      where: { destId: target.destId, status: "APPROVED" },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.destination.update({
      where: { id: target.destId },
      data: {
        rating: Math.round((agg._avg.rating ?? 0) * 10) / 10,
        reviewCount: agg._count,
      },
    });
  }
}

/** PATCH — moderate (approve/reject/pending). */
export const PATCH = handleApi(async (req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const input = reviewModerationSchema.parse(await readJson(req));

  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) return fail("Review not found.", 404);

  const updated = await prisma.review.update({
    where: { id },
    data: { status: input.status },
  });
  await recompute(review);
  return ok({ review: { id: updated.id, status: updated.status } });
});

/** DELETE — remove invalid content (rolls up ratings). */
export const DELETE = handleApi(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) return fail("Review not found.", 404);
  await prisma.review.delete({ where: { id } });
  await recompute(review);
  return ok({ deleted: true });
});
