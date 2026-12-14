import { handleApi, ok, fail, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { destinationInputSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = destinationInputSchema.partial();

/** PATCH /api/admin/destinations/[id] — update (incl. images). */
export const PATCH = handleApi(async (req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const input = patchSchema.parse(await readJson(req));

  const existing = await prisma.destination.findUnique({ where: { id } });
  if (!existing) return fail("Destination not found.", 404);

  if (input.slug && input.slug !== existing.slug) {
    const clash = await prisma.destination.findUnique({ where: { slug: input.slug } });
    if (clash) return fail("That slug is already taken.", 409);
  }

  const { images, ...data } = input;
  const dest = await prisma.destination.update({
    where: { id },
    data: {
      ...data,
      ...(images
        ? {
            images: {
              deleteMany: {},
              create: images.map((img, i) => ({
                url: img.url,
                alt: img.alt ?? input.name ?? existing.name,
                sortOrder: i,
              })),
            },
          }
        : {}),
    },
  });
  return ok({ destination: { id: dest.id, slug: dest.slug } });
});

/** DELETE /api/admin/destinations/[id] — remove (packages must be moved first). */
export const DELETE = handleApi(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const pkgCount = await prisma.tourPackage.count({ where: { destinationId: id } });
  if (pkgCount > 0) {
    return fail(
      `This destination still has ${pkgCount} package(s). Reassign or delete them first.`,
      409,
    );
  }
  await prisma.$transaction([
    prisma.wishlist.deleteMany({ where: { destId: id } }),
    prisma.review.deleteMany({ where: { destId: id } }),
    prisma.destination.delete({ where: { id } }),
  ]);
  return ok({ deleted: true });
});

/** GET — single destination (for edit form). */
export const GET = handleApi(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const dest = await prisma.destination.findUnique({
    where: { id },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });
  if (!dest) return fail("Not found", 404);
  return ok({ destination: dest });
});
