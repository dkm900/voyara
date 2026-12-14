import { handleApi, ok, fail, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const updateSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  title: z.string().trim().max(120).optional(),
  comment: z.string().trim().min(10).max(1200),
});

/** PATCH /api/reviews/[id] — author may edit while it is PENDING/APPROVED. */
export const PATCH = handleApi(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const input = updateSchema.parse(await readJson(req));

  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) return fail("Review not found.", 404);
  if (review.userId !== user.id) return fail("Not your review.", 403);
  if (review.isSample) return fail("Sample reviews cannot be edited.", 400);

  const updated = await prisma.review.update({
    where: { id },
    data: {
      rating: input.rating ?? review.rating,
      title: input.title ?? review.title,
      comment: input.comment,
      status: "PENDING", // re-enters moderation
    },
  });
  return ok({ review: { id: updated.id, status: updated.status } });
});

/** DELETE /api/reviews/[id] — author or admin may remove a review. */
export const DELETE = handleApi(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await ctx.params;
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) return fail("Review not found.", 404);
  if (review.userId !== user.id && user.role !== "ADMIN") {
    return fail("Not allowed.", 403);
  }
  await prisma.review.delete({ where: { id } });
  return ok({ deleted: true });
});
