import { handleApi, ok, fail, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { couponInputSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/coupons */
export const GET = handleApi(async () => {
  await requireAdmin();
  const items = await prisma.coupon.findMany({ orderBy: { validUntil: "desc" } });
  return ok({
    items: items.map((c) => ({
      id: c.id,
      code: c.code,
      description: c.description,
      type: c.type,
      value: c.value,
      minOrderAmount: c.minOrderAmount,
      maxDiscount: c.maxDiscount,
      validUntil: c.validUntil.toISOString(),
      active: c.active,
      usedCount: c.usedCount,
      usageLimit: c.usageLimit,
    })),
  });
});

/** POST /api/admin/coupons — create. */
export const POST = handleApi(async (req) => {
  await requireAdmin();
  const input = couponInputSchema.parse(await readJson(req));
  const clash = await prisma.coupon.findUnique({ where: { code: input.code } });
  if (clash) return fail("That coupon code already exists.", 409);

  const coupon = await prisma.coupon.create({
    data: {
      code: input.code,
      description: input.description,
      type: input.type,
      value: input.value,
      minOrderAmount: input.minOrderAmount,
      maxDiscount: input.maxDiscount ?? null,
      validUntil: new Date(input.validUntil),
      active: input.active,
    },
  });
  return ok({ coupon: { id: coupon.id, code: coupon.code } }, { status: 201 });
});
