import { handleApi, ok, fail, readJson, ApiError } from "@/lib/api";
import { bookingCreateSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import {
  adultUnitPrice,
  childUnitPrice,
  computePricing,
  findValidCoupon,
} from "@/lib/pricing";
import { makeReference } from "@/lib/utils";
import { bookingInclude, toBookingSummary } from "@/lib/bookings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/bookings — create a pending booking.
 * Prices are ALWAYS computed on the server from DB records.
 */
export const POST = handleApi(async (req) => {
  const user = await requireUser();
  if (!rateLimit(`booking:${user.id}`, 20)) {
    return fail("You are booking too quickly. Please wait a moment.", 429);
  }

  const input = bookingCreateSchema.parse(await readJson(req));
  const totalTravellers = input.adults + input.children;

  const pkg = await prisma.tourPackage.findUnique({
    where: { slug: input.packageSlug },
    include: { destination: true },
  });
  if (!pkg || !pkg.published) return fail("This package is no longer available.", 404);

  const travelDate = await prisma.travelDate.findFirst({
    where: { id: input.travelDateId, packageId: pkg.id, active: true },
  });
  if (!travelDate) return fail("Please pick a valid departure date.", 404);
  if (travelDate.date.getTime() < Date.now()) {
    return fail("That departure date has already passed.", 400);
  }

  // seat availability — checked against the row we will update
  const seatsLeft = travelDate.seatsTotal - travelDate.seatsBooked;
  if (seatsLeft < totalTravellers) {
    return fail(
      `Only ${seatsLeft} seat${seatsLeft === 1 ? "" : "s"} left on that date.`,
      409,
    );
  }
  if (totalTravellers < pkg.minTravellers) {
    return fail(`This trip needs at least ${pkg.minTravellers} traveller(s).`, 400);
  }
  if (pkg.maxTravellers != null && totalTravellers > pkg.maxTravellers) {
    return fail(`This trip allows at most ${pkg.maxTravellers} travellers.`, 400);
  }
  if (totalTravellers > 20) return fail("Maximum 20 travellers per booking.", 400);

  // server-side pricing
  const perAdult = adultUnitPrice(pkg, travelDate);
  const perChild = childUnitPrice(pkg.pricePerPerson, pkg.childPrice);

  let coupon = null;
  let couponMessage: string | undefined;
  if (input.couponCode) {
    const probe = computePricing({ perAdult, perChild, adults: input.adults, children: input.children });
    const found = await findValidCoupon(input.couponCode, probe.basePrice + probe.taxAmount);
    if (!found.coupon) {
      return fail(found.reason ?? "Invalid coupon.", 422, { field: "couponCode" });
    }
    coupon = found.coupon;
  }

  const pricing = computePricing({
    perAdult,
    perChild,
    adults: input.adults,
    children: input.children,
    coupon,
  });
  void couponMessage;

  // reference must be unique — retry a few times on the (astronomically rare) clash
  let reference = makeReference();
  for (let i = 0; i < 5; i++) {
    const clash = await prisma.booking.findUnique({ where: { reference } });
    if (!clash) break;
    reference = makeReference();
  }

  try {
    const booking = await prisma.$transaction(async (tx) => {
      // lock the travel row & re-check seats inside the transaction
      const claimed = await tx.travelDate.updateMany({
        where: {
          id: travelDate.id,
          seatsBooked: { lte: travelDate.seatsTotal - totalTravellers },
        },
        data: { seatsBooked: { increment: totalTravellers } },
      });
      if (claimed.count === 0) {
        throw new ApiError("Those seats were just taken. Please pick another date.", 409);
      }

      return tx.booking.create({
        data: {
          reference,
          userId: user.id,
          packageId: pkg.id,
          travelDateId: travelDate.id,
          adults: input.adults,
          children: input.children,
          basePrice: pricing.basePrice,
          taxAmount: pricing.taxAmount,
          discountAmount: pricing.discountAmount,
          couponCode: pricing.couponCode ?? null,
          totalAmount: pricing.totalAmount,
          specialRequests: input.specialRequests,
          status: "PENDING",
          paymentStatus: "PENDING",
          travellers: {
            create: input.travellers.map((t) => ({
              type: t.type,
              name: t.name,
              age: t.age,
              gender: t.gender || null,
              email: t.email || null,
              phone: t.phone || null,
            })),
          },
        },
        include: bookingInclude,
      });
    });

    return ok(
      {
        booking: toBookingSummary(booking),
        pricing: {
          perAdult,
          perChild,
          adults: input.adults,
          children: input.children,
          basePrice: pricing.basePrice,
          taxAmount: pricing.taxAmount,
          discountAmount: pricing.discountAmount,
          totalAmount: pricing.totalAmount,
          couponCode: pricing.couponCode,
          couponMessage,
        },
      },
      { status: 201 },
    );
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw e;
  }
});

/** GET /api/bookings — the signed-in user's booking history. */
export const GET = handleApi(async (req) => {
  const user = await requireUser();
  const status = new URL(req.url).searchParams.get("status");

  const bookings = await prisma.booking.findMany({
    where: {
      userId: user.id,
      ...(status && status !== "ALL" ? { status: status as never } : {}),
    },
    include: bookingInclude,
    orderBy: { createdAt: "desc" },
  });

  return ok({ items: bookings.map(toBookingSummary) });
});
