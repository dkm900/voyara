import { handleApi, ok, fail, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { bookingStatusSchema } from "@/lib/validation";
import { ApiError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * PATCH /api/admin/bookings/[id] — admin status management.
 * Cancellation releases held seats exactly once (guarded transactionally).
 */
export const PATCH = handleApi(async (req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const input = bookingStatusSchema.parse(await readJson(req));

  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) return fail("Booking not found.", 404);

  const releasing =
    input.status === "CANCELLED" || input.status === "REJECTED"
      ? booking.status !== "CANCELLED" && booking.status !== "REJECTED"
      : false;

  const updated = await prisma.$transaction(async (tx) => {
    if (releasing) {
      // claim transition so seats are only ever released once
      const claimed = await tx.booking.updateMany({
        where: { id, status: { notIn: ["CANCELLED", "REJECTED"] } },
        data: {
          ...(input.status ? { status: input.status } : {}),
          cancellationRequested: false,
          cancellationReason: input.notes ?? booking.cancellationReason ?? "Processed by admin",
          paymentStatus:
            booking.paymentStatus === "SUCCESS"
              ? booking.paymentStatus
              : input.status === "REJECTED"
                ? "FAILED"
                : "CANCELLED",
        },
      });
      if (claimed.count === 0) {
        throw new ApiError("Booking was already processed.", 409);
      }
      await tx.travelDate.update({
        where: { id: booking.travelDateId },
        data: { seatsBooked: { decrement: booking.adults + booking.children } },
      });
    } else {
      await tx.booking.update({
        where: { id },
        data: {
          ...(input.status ? { status: input.status } : {}),
          ...(input.cancellationRequested !== undefined
            ? { cancellationRequested: input.cancellationRequested }
            : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        },
      });
    }
    return tx.booking.findUnique({ where: { id } });
  });

  return ok({ booking: { id: updated?.id, status: updated?.status } });
});

/** GET — full booking dossier (customer, travellers, payments). */
export const GET = handleApi(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, role: true } },
      package: { select: { name: true, slug: true, durationDays: true } },
      travelDate: true,
      travellers: true,
      payments: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!booking) return fail("Not found", 404);
  return ok({ booking });
});
