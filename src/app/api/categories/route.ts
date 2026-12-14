import { handleApi, ok } from "@/lib/api";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/categories — package categories for filters and admin forms. */
export const GET = handleApi(async () => {
  const items = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, slug: true, name: true, type: true, icon: true, description: true },
  });
  return ok({ items });
});
