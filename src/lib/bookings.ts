import "server-only";
import { prisma } from "./db";
import type { BookingSummary } from "@/types";
import type { Prisma } from "@/generated/prisma/client";

/** Shared booking loaders/mappers used by API routes, pages and PDF. */

export const bookingInclude = {
  package: {
    include: {
      images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
      destination: { select: { name: true } },
    },
  },
  travelDate: true,
  travellers: { orderBy: { type: "asc" as const } },
  payments: { orderBy: { createdAt: "desc" as const }, take: 1 },
} satisfies Prisma.BookingInclude;

export type BookingRow = NonNullable<Awaited<ReturnType<typeof loadBooking>>>;

export async function loadBooking(reference: string) {
  return prisma.booking.findUnique({
    where: { reference },
    include: bookingInclude,
  });
}

export async function loadBookingById(id: string) {
  return prisma.booking.findUnique({ where: { id }, include: bookingInclude });
}

export function toBookingSummary(b: BookingRow): BookingSummary {
  const latestPayment = b.payments[0];
  return {
    id: b.id,
    reference: b.reference,
    status: b.status,
    paymentStatus: b.paymentStatus,
    adults: b.adults,
    children: b.children,
    basePrice: b.basePrice,
    taxAmount: b.taxAmount,
    discountAmount: b.discountAmount,
    couponCode: b.couponCode,
    totalAmount: b.totalAmount,
    specialRequests: b.specialRequests,
    cancellationRequested: b.cancellationRequested,
    createdAt: b.createdAt.toISOString(),
    package: {
      id: b.package.id,
      name: b.package.name,
      slug: b.package.slug,
      image: b.package.images[0]?.url ?? "",
      durationDays: b.package.durationDays,
      destinationName: b.package.destination.name,
    },
    travelDate: { id: b.travelDate.id, date: b.travelDate.date.toISOString() },
    travellers: b.travellers.map((t) => ({
      type: t.type,
      name: t.name,
      age: t.age,
      gender: t.gender ?? undefined,
    })),
    payment: latestPayment
      ? {
          transactionId: latestPayment.transactionId,
          method: latestPayment.method,
          status: latestPayment.status,
          amount: latestPayment.amount,
          createdAt: latestPayment.createdAt.toISOString(),
        }
      : null,
  };
}
