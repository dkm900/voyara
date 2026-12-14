import { handleApi, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/reviews?status= — moderation queue. */
export const GET = handleApi(async (req) => {
  await requireAdmin();
  const status = new URL(req.url).searchParams.get("status");

  const reviews = await prisma.review.findMany({
    where: status && status !== "ALL" ? { status: status as never } : undefined,
    include: {
      user: { select: { name: true, email: true } },
      package: { select: { name: true } },
      dest: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return ok({
    items: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      status: r.status,
      isSample: r.isSample,
      author: r.user.name,
      email: r.user.email,
      target: r.package?.name ?? r.dest?.name ?? "—",
      targetType: r.package ? "package" : "destination",
      createdAt: r.createdAt.toISOString(),
    })),
  });
});
