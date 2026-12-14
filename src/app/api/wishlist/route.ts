import { handleApi, ok, fail, readJson } from "@/lib/api";
import { wishlistSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { destinationToCard, packageToCard } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/wishlist — the current user's saved destinations & packages. */
export const GET = handleApi(async () => {
  const user = await requireUser();
  const items = await prisma.wishlist.findMany({
    where: { userId: user.id },
    include: {
      dest: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
      package: {
        include: {
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          destination: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
          category: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return ok({
    destinations: items
      .filter((i) => i.dest)
      .map((i) => destinationToCard(i.dest!)),
    packages: items
      .filter((i) => i.package)
      .map((i) => packageToCard(i.package as never)),
  });
});

/** POST /api/wishlist — toggle a destination or package in the wishlist. */
export const POST = handleApi(async (req) => {
  const user = await requireUser();
  const input = wishlistSchema.parse(await readJson(req));

  let destId: string | null = null;
  let packageId: string | null = null;

  if (input.destinationSlug) {
    const d = await prisma.destination.findUnique({
      where: { slug: input.destinationSlug },
      select: { id: true },
    });
    if (!d) return fail("Destination not found.", 404);
    destId = d.id;
  }
  if (input.packageSlug) {
    const p = await prisma.tourPackage.findUnique({
      where: { slug: input.packageSlug },
      select: { id: true },
    });
    if (!p) return fail("Package not found.", 404);
    packageId = p.id;
  }

  const existing = await prisma.wishlist.findFirst({
    where: {
      userId: user.id,
      ...(packageId ? { packageId } : { destId }),
    },
  });

  if (existing) {
    await prisma.wishlist.delete({ where: { id: existing.id } });
    return ok({ saved: false });
  }

  await prisma.wishlist.create({
    data: {
      userId: user.id,
      packageId: packageId ?? null,
      destId: destId ?? null,
    },
  });
  return ok({ saved: true }, { status: 201 });
});
