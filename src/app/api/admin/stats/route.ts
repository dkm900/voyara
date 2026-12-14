import { handleApi, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/stats — dashboard aggregates (all figures are DEMO). */
export const GET = handleApi(async () => {
  await requireAdmin();

  const since = new Date();
  since.setDate(since.getDate() - 30);

  const [
    totalUsers,
    totalBookings,
    totalDestinations,
    totalPackages,
    pendingBookings,
    confirmedBookings,
    revenue,
    recentBookings,
    popularDestinations,
    bookingsByDay,
    paymentsByStatus,
    reviewsPending,
    subscribers,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.booking.count(),
    prisma.destination.count(),
    prisma.tourPackage.count({ where: { published: true } }),
    prisma.booking.count({ where: { status: "PENDING" } }),
    prisma.booking.count({ where: { status: "CONFIRMED" } }),
    prisma.payment.aggregate({
      where: { status: { in: ["SUCCESS", "PENDING_ON_ARRIVAL"] } },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.booking.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        package: { select: { name: true } },
      },
    }),
    prisma.destination.findMany({
      orderBy: { reviewCount: "desc" },
      take: 6,
      select: { name: true, reviewCount: true, rating: true, type: true },
    }),
    prisma.$queryRaw<Array<{ day: string; count: bigint }>>`
      SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS day, COUNT(*)::bigint AS count
      FROM "Booking"
      WHERE "createdAt" >= ${since}
      GROUP BY 1 ORDER BY 1`,
    prisma.payment.groupBy({ by: ["status"], _count: true, _sum: { amount: true } }),
    prisma.review.count({ where: { status: "PENDING" } }),
    prisma.newsletterSubscriber.count(),
  ]);

  // bookings per package (popularity)
  const pkgPopularity = await prisma.booking.groupBy({
    by: ["packageId"],
    _count: true,
  });
  const pkgIds = pkgPopularity.map((p) => p.packageId);
  const pkgs = await prisma.tourPackage.findMany({
    where: { id: { in: pkgIds } },
    select: { id: true, name: true },
  });
  const popularity = pkgPopularity
    .map((p) => ({
      name: pkgs.find((k) => k.id === p.packageId)?.name ?? "Unknown",
      bookings: p._count,
    }))
    .sort((a, b) => b.bookings - a.bookings)
    .slice(0, 6);

  return ok({
    totals: {
      users: totalUsers,
      bookings: totalBookings,
      destinations: totalDestinations,
      packages: totalPackages,
      pendingBookings,
      confirmedBookings,
      reviewsPending,
      subscribers,
      demoPaymentVolume: revenue._sum.amount ?? 0,
      demoPaymentCount: revenue._count,
    },
    recentBookings: recentBookings.map((b) => ({
      reference: b.reference,
      customer: b.user.name,
      email: b.user.email,
      package: b.package.name,
      amount: b.totalAmount,
      status: b.status,
      paymentStatus: b.paymentStatus,
      createdAt: b.createdAt.toISOString(),
    })),
    popularDestinations,
    bookingsByDay: bookingsByDay.map((r) => ({
      day: r.day,
      count: Number(r.count),
    })),
    paymentsByStatus: paymentsByStatus.map((p) => ({
      status: p.status,
      count: p._count,
      amount: p._sum.amount ?? 0,
    })),
    popularity,
  });
});
