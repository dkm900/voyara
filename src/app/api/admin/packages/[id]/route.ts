import { handleApi, ok, fail, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { packageInputSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = packageInputSchema.partial();

/** GET — single package with itinerary & dates (edit form). */
export const GET = handleApi(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const pkg = await prisma.tourPackage.findUnique({
    where: { id },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      itinerary: { orderBy: { dayNumber: "asc" } },
      dates: { orderBy: { date: "asc" } },
    },
  });
  if (!pkg) return fail("Not found", 404);
  return ok({ package: pkg });
});

/** PATCH — update package, replacing itinerary/dates/images when provided. */
export const PATCH = handleApi(async (req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const input = patchSchema.parse(await readJson(req));

  const existing = await prisma.tourPackage.findUnique({ where: { id } });
  if (!existing) return fail("Package not found.", 404);
  if (input.slug && input.slug !== existing.slug) {
    const clash = await prisma.tourPackage.findUnique({ where: { slug: input.slug } });
    if (clash) return fail("That slug is already taken.", 409);
  }

  const { images, itinerary, dates, ...data } = input;

  // never reduce seats below what is already booked
  if (input.seatsTotal != null) {
    const booked = await prisma.travelDate.aggregate({
      where: { packageId: id },
      _max: { seatsBooked: true },
    });
    const maxBooked = booked._max.seatsBooked ?? 0;
    if (input.seatsTotal < maxBooked) {
      return fail(
        `seatsTotal cannot be lower than ${maxBooked} (already booked).`,
        400,
      );
    }
  }

  const pkg = await prisma.$transaction(async (tx) => {
    const row = await tx.tourPackage.update({
      where: { id },
      data: {
        ...data,
        ...(images
          ? {
              images: {
                deleteMany: {},
                create: images.map((img, i) => ({
                  url: img.url,
                  alt: img.alt ?? existing.name,
                  sortOrder: i,
                })),
              },
            }
          : {}),
        ...(itinerary
          ? {
              itinerary: {
                deleteMany: {},
                create: itinerary.map((d) => ({
                  dayNumber: d.dayNumber,
                  title: d.title,
                  description: d.description,
                  meals: d.meals ?? "",
                  stay: d.stay ?? "",
                })),
              },
            }
          : {}),
      },
    });

    if (dates) {
      // keep future dates that already have bookings; replace the rest
      const withBookings = await tx.travelDate.findMany({
        where: { packageId: id, seatsBooked: { gt: 0 } },
        select: { id: true, date: true },
      });
      const keepIds = withBookings
        .filter((d) => dates.some((nd) => new Date(nd.date).toDateString() === d.date.toDateString()))
        .map((d) => d.id);

      await tx.travelDate.deleteMany({
        where: { packageId: id, id: { notIn: keepIds } },
      });

      for (const d of dates) {
        const when = new Date(d.date);
        const already = await tx.travelDate.findFirst({
          where: { packageId: id, date: when },
        });
        if (already) {
          await tx.travelDate.update({
            where: { id: already.id },
            data: { seatsTotal: d.seatsTotal, priceOverride: d.priceOverride ?? null, active: true },
          });
        } else {
          await tx.travelDate.create({
            data: {
              packageId: id,
              date: when,
              seatsTotal: d.seatsTotal,
              priceOverride: d.priceOverride ?? null,
            },
          });
        }
      }
    }

    return row;
  });

  return ok({ package: { id: pkg.id, slug: pkg.slug } });
});

/** DELETE — only when no bookings reference it. */
export const DELETE = handleApi(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const bookings = await prisma.booking.count({ where: { packageId: id } });
  if (bookings > 0) {
    // unpublish instead of deleting history
    await prisma.tourPackage.update({ where: { id }, data: { published: false } });
    return ok({ unpublished: true, bookings });
  }
  await prisma.$transaction([
    prisma.wishlist.deleteMany({ where: { packageId: id } }),
    prisma.review.deleteMany({ where: { packageId: id } }),
    prisma.tourPackage.delete({ where: { id } }),
  ]);
  return ok({ deleted: true });
});
