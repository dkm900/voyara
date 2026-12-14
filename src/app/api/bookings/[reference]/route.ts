import { handleApi, fail, ok, readJson, ApiError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { toBookingSummary, loadBooking } from "@/lib/bookings";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cancelSchema = z.object({
  action: z.enum(["REQUEST_CANCEL", "CANCEL"]),
  reason: z.string().max(300).optional(),
});

/**
 * GET /api/bookings/[reference] — booking detail for its owner (or admin).
 */
export const GET = handleApi(async (_req, ctx: { params: Promise<{ reference: string }> }) => {
  const user = await requireUser();
  const { reference } = await ctx.params;
  const booking = await loadBooking(reference);
  if (!booking) return fail("Booking not found.", 404);
  if (booking.userId !== user.id && user.role !== "ADMIN") {
    return fail("You do not have access to this booking.", 403);
  }
  return ok({ booking: toBookingSummary(booking) });
});

/**
 * PATCH /api/bookings/[reference]
 *  - CANCEL: instant self-cancellation of an unpaid (PENDING) booking
 *  - REQUEST_CANCEL: cancellation request for a confirmed booking (admin processes)
 */
export const PATCH = handleApi(async (req, ctx: { params: Promise<{ reference: string }> }) => {
  const user = await requireUser();
  const { reference } = await ctx.params;
  const input = cancelSchema.parse(await readJson(req));

  const booking = await prisma.booking.findUnique({
    where: { reference },
    include: { travelDate: true },
  });
  if (!booking) return fail("Booking not found.", 404);
  if (booking.userId !== user.id) return fail("Not your booking.", 403);

  if (input.action === "CANCEL") {
    if (booking.status !== "PENDING") {
      return fail(
        "Only unpaid bookings can be cancelled instantly. Please request cancellation instead.",
        400,
      );
    }
    await prisma.$transaction(async (tx) => {
      const claimed = await tx.booking.updateMany({
        where: { id: booking.id, status: "PENDING" },
        data: {
          status: "CANCELLED",
          paymentStatus: booking.paymentStatus === "PENDING" ? "CANCELLED" : booking.paymentStatus,
          cancellationReason: input.reason ?? "Cancelled by customer",
        },
      });
      if (claimed.count === 0)
        throw new ApiError("Booking already changed. Refresh and try again.", 409);
      await tx.travelDate.update({
        where: { id: booking.travelDateId },
        data: { seatsBooked: { decrement: booking.adults + booking.children } },
      });
      return tx.booking.findUnique({ where: { id: booking.id } })!;
    });
    const full = await loadBooking(reference);
    return ok({ booking: full ? toBookingSummary(full) : null });
  }

  // REQUEST_CANCEL
  if (!["CONFIRMED", "PENDING"].includes(booking.status)) {
    return fail("This booking cannot be cancelled.", 400);
  }
  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: { cancellationRequested: true, cancellationReason: input.reason ?? "Customer requested cancellation" },
  });
  const full = await loadBooking(updated.reference);
  return ok({ booking: full ? toBookingSummary(full) : null });
});
