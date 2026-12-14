import { handleApi, ok, fail, readJson, ApiError } from "@/lib/api";
import { paymentSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { makeTransactionId } from "@/lib/utils";
import { computePricing, adultUnitPrice, childUnitPrice } from "@/lib/pricing";
import { loadBooking, toBookingSummary } from "@/lib/bookings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/payments — process a COMPLETELY SIMULATED demo payment.
 *
 * • No real gateway, no real money, no sensitive credentials accepted.
 * • The amount is recomputed server-side from DB records and must match
 *   the booking's stored total (server is the source of truth).
 * • Scenarios: SUCCESS / FAILED / CANCELLED — plus CASH_ON_ARRIVAL which
 *   confirms the booking with a PENDING_ON_ARRIVAL payment status.
 * • Duplicate successful processing is prevented transactionally.
 */
export const POST = handleApi(async (req) => {
  const user = await requireUser();
  if (!rateLimit(`pay:${user.id}`, 30)) {
    return fail("Too many payment attempts. Please wait a minute.", 429);
  }

  const input = paymentSchema.parse(await readJson(req));

  const booking = await loadBooking(input.bookingReference);
  if (!booking) return fail("Booking not found.", 404);
  if (booking.userId !== user.id) return fail("Not your booking.", 403);

  if (booking.status === "CONFIRMED") {
    return fail("This booking is already confirmed.", 409);
  }
  if (booking.status !== "PENDING") {
    return fail("This booking is not awaiting payment.", 409);
  }

  const alreadyPaid = booking.payments.find(
    (p) => p.status === "SUCCESS" || p.status === "PENDING_ON_ARRIVAL",
  );
  if (alreadyPaid) {
    return fail("A payment has already been recorded for this booking.", 409);
  }

  /* ---- server-side amount validation -------------------------------- */

  const travelDate = await prisma.travelDate.findUnique({
    where: { id: booking.travelDateId },
  });
  const pkg = await prisma.tourPackage.findUnique({
    where: { id: booking.packageId },
  });
  if (!pkg || !travelDate) return fail("Package data changed — please contact support.", 500);

  const recomputed = computePricing({
    perAdult: adultUnitPrice(pkg, travelDate),
    perChild: childUnitPrice(pkg.pricePerPerson, pkg.childPrice),
    adults: booking.adults,
    children: booking.children,
    coupon: booking.couponCode
      ? ((await prisma.coupon.findUnique({ where: { code: booking.couponCode } })) as never)
      : null,
  });

  // The stored total must match the server recomputation. If it doesn't
  // (e.g. admin changed a price after booking), we charge the stored amount
  // but never the client-provided one — the client never sends an amount.
  const amount = booking.totalAmount;
  if (recomputed.totalAmount !== booking.totalAmount) {
    console.warn(
      `[payments] pricing drift on ${booking.reference}: stored=${booking.totalAmount} recomputed=${recomputed.totalAmount} — using stored`,
    );
  }

  /* ---- cash on arrival ---------------------------------------------- */

  if (input.method === "CASH_ON_ARRIVAL") {
    const result = await prisma.$transaction(async (tx) => {
      const claimed = await tx.booking.updateMany({
        where: { id: booking.id, status: "PENDING" },
        data: { status: "CONFIRMED", paymentStatus: "PENDING_ON_ARRIVAL" },
      });
      if (claimed.count === 0)
        throw new ApiError("This booking was just updated. Refresh and try again.", 409);

      return tx.payment.create({
        data: {
          transactionId: makeTransactionId(),
          bookingId: booking.id,
          userId: user.id,
          amount,
          method: "CASH_ON_ARRIVAL",
          status: "PENDING_ON_ARRIVAL",
        },
      });
    });

    const full = await loadBooking(booking.reference);
    return ok({
      payment: {
        transactionId: result.transactionId,
        status: result.status,
        method: result.method,
        amount: result.amount,
      },
      booking: full ? toBookingSummary(full) : null,
      demo: true,
    });
  }

  /* ---- simulated scenarios ------------------------------------------ */

  const scenario = input.scenario ?? "SUCCESS";
  const transactionId = makeTransactionId();

  if (scenario === "CANCELLED") {
    const payment = await prisma.payment.create({
      data: {
        transactionId,
        bookingId: booking.id,
        userId: user.id,
        amount,
        method: input.method,
        status: "CANCELLED",
        failureReason: "Demo payment cancelled by customer before completion",
      },
    });
    await prisma.booking.update({
      where: { id: booking.id },
      data: { paymentStatus: "CANCELLED" },
    });
    const full = await loadBooking(booking.reference);
    return ok({
      payment: {
        transactionId: payment.transactionId,
        status: payment.status,
        method: payment.method,
        amount: payment.amount,
      },
      booking: full ? toBookingSummary(full) : null,
      scenario: "CANCELLED",
      demo: true,
    });
  }

  if (scenario === "FAILED") {
    const payment = await prisma.payment.create({
      data: {
        transactionId,
        bookingId: booking.id,
        userId: user.id,
        amount,
        method: input.method,
        status: "FAILED",
        failureReason: "Demo failure — simulated insufficient funds / declined transaction",
      },
    });
    await prisma.booking.update({
      where: { id: booking.id },
      data: { paymentStatus: "FAILED" },
    });
    const full = await loadBooking(booking.reference);
    return ok(
      {
        payment: {
          transactionId: payment.transactionId,
          status: payment.status,
          method: payment.method,
          amount: payment.amount,
        },
        booking: full ? toBookingSummary(full) : null,
        scenario: "FAILED",
        demo: true,
      },
      { status: 200 },
    );
  }

  /* ---- SUCCESS ------------------------------------------------------- */

  try {
    const result = await prisma.$transaction(async (tx) => {
      // atomic claim: only a PENDING booking can flip to CONFIRMED
      const claimed = await tx.booking.updateMany({
        where: { id: booking.id, status: "PENDING" },
        data: { status: "CONFIRMED", paymentStatus: "SUCCESS" },
      });
      if (claimed.count === 0)
        throw new ApiError("This booking was already processed.", 409);

      const payment = await tx.payment.create({
        data: {
          transactionId,
          bookingId: booking.id,
          userId: user.id,
          amount,
          method: input.method,
          status: "SUCCESS",
        },
      });

      if (booking.couponCode) {
        await tx.coupon.updateMany({
          where: { code: booking.couponCode },
          data: { usedCount: { increment: 1 } },
        });
      }

      return payment;
    });

    const full = await loadBooking(booking.reference);
    return ok(
      {
        payment: {
          transactionId: result.transactionId,
          status: result.status,
          method: result.method,
          amount: result.amount,
        },
        booking: full ? toBookingSummary(full) : null,
        scenario: "SUCCESS",
        demo: true,
      },
      { status: 201 },
    );
  } catch (e) {
    if (e instanceof ApiError) {
      // duplicate processing attempt → surface as 409
      return fail(e.message, 409);
    }
    throw e;
  }
});
