import { handleApi, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/users?q= — user management list. */
export const GET = handleApi(async (req) => {
  await requireAdmin();
  const q = new URL(req.url).searchParams.get("q")?.trim();

  const users = await prisma.user.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        }
      : undefined,
    include: { _count: { select: { bookings: true, reviews: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return ok({
    items: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      isActive: u.isActive,
      bookingCount: u._count.bookings,
      reviewCount: u._count.reviews,
      createdAt: u.createdAt.toISOString(),
    })),
  });
});
