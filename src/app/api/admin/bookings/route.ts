import { handleApi, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/bookings?q=&status=&page= — searchable booking list. */
export const GET = handleApi(async (req) => {
  await requireAdmin();
  const p = new URL(req.url).searchParams;
  const q = p.get("q")?.trim();
  const status = p.get("status");
  const payment = p.get("payment");
  const page = Math.max(1, Number(p.get("page") ?? 1));
  const pageSize = 20;

  const where = {
    ...(status && status !== "ALL" ? { status: status as never } : {}),
    ...(payment && payment !== "ALL" ? { paymentStatus: payment as never } : {}),
    ...(q
      ? {
          OR: [
            { reference: { contains: q, mode: "insensitive" as const } },
            { user: { name: { contains: q, mode: "insensitive" as const } } },
            { user: { email: { contains: q, mode: "insensitive" as const } } },
            { package: { name: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [total, bookings] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        package: { select: { name: true, slug: true } },
        travelDate: { select: { date: true } },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return ok({
    items: bookings.map((b) => ({
      id: b.id,
      reference: b.reference,
      customer: b.user.name,
      email: b.user.email,
      package: b.package.name,
      date: b.travelDate.date.toISOString(),
      travellers: b.adults + b.children,
      amount: b.totalAmount,
      status: b.status,
      paymentStatus: b.paymentStatus,
      cancellationRequested: b.cancellationRequested,
      cancellationReason: b.cancellationReason,
      transactionId: b.payments[0]?.transactionId ?? null,
      createdAt: b.createdAt.toISOString(),
    })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});
