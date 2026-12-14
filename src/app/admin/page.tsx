import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertCircle,
  IndianRupee,
  MapPinned,
  Package,
  TrendingUp,
  Users,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  BookingsChart,
  PopularityChart,
  StatusChart,
} from "@/components/admin/Charts";
import { cn, formatDate, formatINR, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin overview" };

export default async function AdminOverviewPage() {
  await requireAdmin();

  const since = new Date(Date.now() - 30 * 86400_000);

  const [
    totalUsers,
    totalBookings,
    totalDestinations,
    totalPackages,
    pendingBookings,
    confirmedBookings,
    revenueAgg,
    recentBookings,
    popularDestinations,
    bookingsByDay,
    paymentsByStatus,
    reviewsPending,
    subscribers,
    pkgPopularityRaw,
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
      take: 7,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        package: { select: { name: true } },
      },
    }),
    prisma.destination.findMany({
      orderBy: { reviewCount: "desc" },
      take: 6,
      select: { name: true, reviewCount: true, rating: true, type: true, published: true },
    }),
    prisma.$queryRaw<Array<{ day: string; count: bigint }>>`
      SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS day, COUNT(*)::bigint AS count
      FROM "Booking" WHERE "createdAt" >= ${since}
      GROUP BY 1 ORDER BY 1`,
    prisma.payment.groupBy({ by: ["status"], _count: true, _sum: { amount: true } }),
    prisma.review.count({ where: { status: "PENDING" } }),
    prisma.newsletterSubscriber.count(),
    prisma.booking.groupBy({ by: ["packageId"], _count: true }),
  ]);

  const pkgIds = pkgPopularityRaw.map((p) => p.packageId);
  const pkgs = await prisma.tourPackage.findMany({
    where: { id: { in: pkgIds } },
    select: { id: true, name: true },
  });
  const popularity = pkgPopularityRaw
    .map((p) => ({
      name: pkgs.find((k) => k.id === p.packageId)?.name ?? "Removed package",
      bookings: p._count,
    }))
    .sort((a, b) => b.bookings - a.bookings)
    .slice(0, 6);

  const kpis = [
    {
      label: "Registered users",
      value: totalUsers.toLocaleString("en-IN"),
      icon: <Users className="h-5 w-5" />,
      tone: "bg-ink-900 text-gold",
    },
    {
      label: "Total bookings",
      value: totalBookings.toLocaleString("en-IN"),
      sub: `${confirmedBookings} confirmed`,
      icon: <TrendingUp className="h-5 w-5" />,
      tone: "bg-teal/15 text-teal",
    },
    {
      label: "Destinations live",
      value: totalDestinations.toLocaleString("en-IN"),
      icon: <MapPinned className="h-5 w-5" />,
      tone: "bg-gold/15 text-gold-dark",
    },
    {
      label: "Packages published",
      value: totalPackages.toLocaleString("en-IN"),
      icon: <Package className="h-5 w-5" />,
      tone: "bg-clay/15 text-clay",
    },
    {
      label: "Demo payment volume",
      value: formatINR(revenueAgg._sum.amount ?? 0),
      sub: `${revenueAgg._count} demo transactions`,
      icon: <IndianRupee className="h-5 w-5" />,
      tone: "bg-success/15 text-success",
      demo: true,
    },
    {
      label: "Awaiting action",
      value: (pendingBookings + reviewsPending).toString(),
      sub: `${pendingBookings} unpaid bookings · ${reviewsPending} reviews`,
      icon: <AlertCircle className="h-5 w-5" />,
      tone: "bg-danger/15 text-danger",
    },
  ];

  return (
    <div className="space-y-6">
      {/* demo banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-clay/40 bg-clay/10 px-5 py-3.5">
        <p className="text-sm font-semibold text-ink-900">
          <span className="mr-2 rounded-full bg-clay px-2.5 py-1 text-[0.6rem] font-bold text-white uppercase">
            Demo data
          </span>
          All revenue and payment figures below are simulated — no real money
          has moved through this platform.
        </p>
        <span className="text-xs text-ink-400">
          {subscribers} newsletter subscribers
        </span>
      </div>

      {/* KPI grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="relative overflow-hidden rounded-3xl border border-ink-900/8 bg-white p-5 shadow-card"
          >
            <div className="flex items-start justify-between">
              <span className={cn("grid h-11 w-11 place-items-center rounded-2xl", k.tone)}>
                {k.icon}
              </span>
              {k.demo && (
                <span className="rounded-full bg-clay/12 px-2.5 py-1 text-[0.58rem] font-bold text-clay uppercase">
                  Demo
                </span>
              )}
            </div>
            <p className="display mt-4 text-2xl font-semibold text-ink-900">{k.value}</p>
            <p className="text-[0.62rem] font-bold tracking-widest text-ink-300 uppercase">
              {k.label}
            </p>
            {k.sub && <p className="mt-1 text-xs text-ink-400">{k.sub}</p>}
          </div>
        ))}
      </div>

      {/* charts */}
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="rounded-3xl border border-ink-900/8 bg-white p-6 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="display text-lg font-semibold text-ink-900">
                Booking analytics
              </h2>
              <p className="text-xs text-ink-400">New bookings over the last 30 days</p>
            </div>
            <span className="rounded-full bg-cream-100 px-3 py-1.5 text-[0.62rem] font-bold text-ink-400 uppercase">
              Demo
            </span>
          </div>
          <BookingsChart
            data={bookingsByDay.map((r) => ({ day: r.day, count: Number(r.count) }))}
          />
        </section>

        <section className="rounded-3xl border border-ink-900/8 bg-white p-6 shadow-card">
          <h2 className="display text-lg font-semibold text-ink-900">
            Payment outcomes
          </h2>
          <p className="mb-4 text-xs text-ink-400">By demo transaction status</p>
          <StatusChart
            data={paymentsByStatus.map((p) => ({
              status: p.status,
              count: p._count,
              amount: p._sum.amount ?? 0,
            }))}
          />
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        {/* recent bookings */}
        <section className="overflow-hidden rounded-3xl border border-ink-900/8 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-ink-900/8 px-6 py-4">
            <div>
              <h2 className="display text-lg font-semibold text-ink-900">
                Recent bookings
              </h2>
              <p className="text-xs text-ink-400">Latest activity across the store</p>
            </div>
            <Link
              href="/admin/bookings"
              className="text-xs font-bold text-gold-dark hover:underline"
            >
              Manage all →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead>
                <tr className="bg-cream-100/70 text-[0.6rem] font-bold tracking-widest text-ink-400 uppercase">
                  <th className="px-6 py-3">Reference</th>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Package</th>
                  <th className="px-6 py-3">Amount</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((b) => (
                  <tr key={b.id} className="border-t border-ink-900/6 hover:bg-cream-100/50">
                    <td className="px-6 py-3.5">
                      <span className="font-mono text-xs text-ink-800">{b.reference}</span>
                      <span className="block text-[0.65rem] text-ink-400">
                        {timeAgo(b.createdAt)}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="block font-semibold text-ink-900">{b.user.name}</span>
                      <span className="block text-[0.65rem] text-ink-400">{b.user.email}</span>
                    </td>
                    <td className="max-w-44 truncate px-6 py-3.5 text-ink-800">
                      {b.package.name}
                    </td>
                    <td className="px-6 py-3.5 font-bold text-ink-900">
                      {formatINR(b.totalAmount)}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-[0.58rem] font-bold uppercase",
                          b.status === "CONFIRMED"
                            ? "bg-success/12 text-success"
                            : b.status === "PENDING"
                              ? "bg-clay/12 text-clay"
                              : b.status === "CANCELLED"
                                ? "bg-ink-900/8 text-ink-400"
                                : "bg-teal/12 text-teal",
                        )}
                      >
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {recentBookings.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-sm text-ink-400">
                      No bookings yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* popular destinations */}
        <section className="rounded-3xl border border-ink-900/8 bg-white p-6 shadow-card">
          <h2 className="display text-lg font-semibold text-ink-900">
            Popular destinations
          </h2>
          <p className="mb-4 text-xs text-ink-400">By review volume</p>
          <ol className="space-y-3">
            {popularDestinations.map((d, i) => (
              <li key={d.name} className="flex items-center gap-3">
                <span className="display w-7 text-lg font-semibold text-gold">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink-900">
                    {d.name}
                  </span>
                  <span className="text-[0.65rem] text-ink-400">
                    {d.type.replace("_", " ").toLowerCase()} · ★ {d.rating.toFixed(1)}
                    {!d.published && " · draft"}
                  </span>
                </span>
                <span className="rounded-full bg-cream-100 px-3 py-1 text-xs font-bold text-ink-800">
                  {d.reviewCount}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-5 border-t border-ink-900/8 pt-4 text-xs text-ink-400">
            Last updated {formatDate(new Date())}
          </p>
        </section>
      </div>

      {/* package popularity */}
      <section className="rounded-3xl border border-ink-900/8 bg-white p-6 shadow-card">
        <h2 className="display text-lg font-semibold text-ink-900">
          Package popularity
        </h2>
        <p className="mb-4 text-xs text-ink-400">Bookings per package (all time)</p>
        <PopularityChart data={popularity} />
      </section>
    </div>
  );
}
